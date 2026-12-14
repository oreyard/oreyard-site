// `npm test`. The alerts' second half: time zones, quiet hours, limits, snooze and pause, and news
// from GitHub through the signed hook (worker/clock.js, worker/alerts.js, worker/hook.js), on a real
// D1 database made by Miniflare. ntfy is played by a fake `fetch`.

import assert from "node:assert/strict"
import { createHmac } from "node:crypto"
import { readFileSync } from "node:fs"
import { after, afterEach, before, beforeEach, test } from "node:test"
import { Miniflare, convertV4MiniflareOptions } from "miniflare"

import { admin } from "./admin.js"
import { check, forgetOld } from "./alerts.js"
import { lastDue, momentOf, quietUntil, wallClock } from "./clock.js"
import { hook } from "./hook.js"
import { readLimits, readRule, readSettings, readUntil } from "./rules.js"

// Monday 14 Dec 2026, 00:00 in India.
const MONDAY = Date.UTC(2026, 11, 13, 18, 30) / 1000
const H = 3600
const D = 86400
const SECRET = "test-hook-secret"

let mf, db
before(async () => {
  mf = new Miniflare(convertV4MiniflareOptions({ modules: true, script: "export default { fetch() { return new Response('') } }", compatibilityDate: "2026-12-01", d1Databases: ["VISITS"] }))
  db = await mf.getD1Database("VISITS")
})
after(() => mf.dispose())

let posted
const realFetch = globalThis.fetch
beforeEach(async () => {
  for (const table of ["hits", "goals", "funnels", "rules", "destinations", "sent", "alert_settings", "outside"]) await db.prepare(`DROP TABLE IF EXISTS ${table}`).run()
  for (const file of ["0001_visitors.sql", "0002_hits.sql", "0003_goals.sql", "0004_alerts.sql", "0005_calm.sql"]) {
    const sql = readFileSync(new URL(`./migrations/${file}`, import.meta.url), "utf8").replace(/^\s*--.*$/gm, "")
    for (const statement of sql.split(";").map((s) => s.trim()).filter(Boolean)) await db.prepare(statement).run()
  }
  // Only the rules a test turns on.
  await db.prepare("UPDATE rules SET enabled = 0").run()
  await db.prepare("INSERT INTO destinations (name, server, topic, created) VALUES ('Phone', 'https://ntfy.sh', 'oreyard-test', 0)").run()
  posted = []
  globalThis.fetch = async (url, init) => {
    posted.push(JSON.parse(init.body))
    return new Response("{}")
  }
})
afterEach(() => {
  globalThis.fetch = realFetch
})

/** The counter, answering `active` PCs (and, for the hour chart, PCs every hour). */
const counter = (active = 25) => ({
  read: async (span) =>
    span.unit === "hour"
      ? { chart: [{ at: Math.floor(span.end / H) * H - H, pcs: 1 }] }
      : { live: { pcs: 1, servers: 1, players: 1, lagging: 1 }, now: { active, new: 0, started: 0, joined: 0, downloads: 0 }, before: { active: 1 }, places: [] },
})
const env = (more = {}) => ({ VISITS: db, COUNTER: counter(), HOOK_SECRET: SECRET, ...more })
const sent = async () => (await db.prepare("SELECT rule, rule_name, status, error, release, via, title, text FROM sent ORDER BY id").all()).results
const settings = (value) => db.prepare("UPDATE alert_settings SET value = ? WHERE id = 1").bind(JSON.stringify(value)).run()
/** A rule that fires once each time it's checked ("worlds that lag" above 0, starting afresh), with a priority. */
async function lagRule({ priority = 3, limits = {}, name = "Lag" } = {}) {
  const rule = readRule({
    name,
    watch: { metric: "app.live.lagging", window: "now" },
    send: { when: "above", value: 0 },
    message: { title: `${name}: {value}`, text: "A world lags.", priority },
    limits,
  })
  assert.equal(typeof rule, "object", String(rule))
  const row = await db
    .prepare("INSERT INTO rules (name, enabled, watch, send, message, destinations, limits, created) VALUES (?, 1, ?, ?, ?, '[]', ?, 0) RETURNING id")
    .bind(rule.name, JSON.stringify(rule.watch), JSON.stringify(rule.send), JSON.stringify(rule.message), JSON.stringify(rule.limits))
    .first()
  return row.id
}
/** Forgets what a rule saw, so the next check is news again. */
const fresh = (id) => db.prepare("UPDATE rules SET state = '{}' WHERE id = ?").bind(id).run()

test("wall clocks in any time zone, through summer time", () => {
  assert.deepEqual(wallClock("Asia/Kolkata", MONDAY), { year: 2026, month: 12, day: 14, hour: 0, minute: 0, weekday: 1 })
  // London moves its clocks on 28 March 2027: 09:00 is 09:00 UTC before, 08:00 UTC after.
  assert.equal(momentOf("Europe/London", 2027, 3, 27, 9, 0), Date.UTC(2027, 2, 27, 9) / 1000)
  assert.equal(momentOf("Europe/London", 2027, 3, 29, 9, 0), Date.UTC(2027, 2, 29, 8) / 1000)
  assert.equal(lastDue({ every: "day", time: "09:00" }, Date.UTC(2027, 2, 29, 12) / 1000, "Europe/London"), Date.UTC(2027, 2, 29, 8) / 1000)
  assert.equal(lastDue({ every: "day", time: "21:00" }, MONDAY + 21 * H, "Asia/Kolkata"), MONDAY + 21 * H)
  // New York jumps from 02:00 to 03:00 on 14 March 2027: 03:30 there is 07:30 UTC, which takes a second look.
  assert.equal(momentOf("America/New_York", 2027, 3, 14, 3, 30), Date.UTC(2027, 2, 14, 7, 30) / 1000)
  // Day 0 is the month before's last day.
  assert.equal(momentOf("Asia/Kolkata", 2027, 3, 0, 12, 0), Date.UTC(2027, 1, 28, 6, 30) / 1000)
})

test("quiet hours, over midnight or not, and when they end", () => {
  const night = { from: "23:00", to: "08:00" }
  assert.equal(quietUntil(night, MONDAY + 22 * H), null)
  assert.equal(quietUntil(night, MONDAY + 23.5 * H), MONDAY + D + 8 * H)
  assert.equal(quietUntil(night, MONDAY + 3 * H), MONDAY + 8 * H)
  assert.equal(quietUntil(night, MONDAY + 8 * H), null)
  const lunch = { from: "13:00", to: "14:00" }
  assert.equal(quietUntil(lunch, MONDAY + 13.5 * H), MONDAY + 14 * H)
  assert.equal(quietUntil(lunch, MONDAY + 15 * H), null)
  assert.equal(quietUntil(null, MONDAY + 3 * H), null)
})

test("limits, settings and snoozes are refused unless they make sense", () => {
  assert.deepEqual(readLimits(undefined), { hour: null, day: null, cooldown: null, quiet: "default" })
  assert.deepEqual(readLimits({ hour: 2, cooldown: 6, quiet: { from: "22:00", to: "07:00" } }), { hour: 2, day: null, cooldown: 6, quiet: { from: "22:00", to: "07:00" } })
  assert.equal(readLimits({ hour: 0 }), "bad-limits")
  assert.equal(readLimits({ cooldown: 0.1 }), "bad-limits")
  assert.equal(readLimits({ quiet: "sometimes" }), "bad-quiet")
  assert.equal(readLimits({ quiet: { from: "22:00", to: "22:00" } }), "bad-quiet")
  const good = { quiet: { from: "23:00", to: "08:00" }, urgent: true, cap: 50, tz: "Europe/Berlin" }
  assert.deepEqual(readSettings(good), good)
  assert.deepEqual(readSettings({ ...good, quiet: null }).quiet, null)
  assert.equal(readSettings({ ...good, tz: "Mars/Olympus" }), "bad-tz")
  assert.equal(readSettings({ ...good, cap: 300 }), "bad-settings")
  assert.equal(readSettings({ ...good, quiet: { from: "25:00", to: "08:00" } }), "bad-quiet")
  assert.deepEqual(readUntil({ until: MONDAY + H }, MONDAY), { until: MONDAY + H })
  assert.deepEqual(readUntil({ until: null }, MONDAY), { until: null })
  assert.equal(readUntil({ until: true }, MONDAY), null)
  assert.deepEqual(readUntil({ until: true }, MONDAY, true), { until: true })
  assert.equal(readUntil({ until: MONDAY - H }, MONDAY), null)
  assert.equal(readUntil({ until: MONDAY + 400 * D }, MONDAY), null)
})

test("quiet hours hold messages, and send them together when they end; urgent can break through", async () => {
  const lag = await lagRule()
  const urgent = await lagRule({ priority: 5, name: "Urgent" })
  await lagRule({ name: "Any time", limits: { quiet: "never" } })
  await check(env(), MONDAY + 23.5 * H)
  // Only the urgent one and the one that ignores quiet hours went.
  assert.deepEqual(posted.map((p) => p.title).sort(), ["Any time: 1", "Urgent: 1"])
  const queued = (await sent()).filter((s) => s.status === "queued")
  assert.deepEqual(queued.map((s) => [s.rule, s.release, s.error]), [[lag, MONDAY + D + 8 * H, "quiet hours, until 08:00"]])

  // Another one from the same rule in the night.
  await fresh(lag)
  await check(env(), MONDAY + D + 2 * H)
  assert.equal(posted.length, 2)
  // Still night at 07:55; at 08:00 both go, as one message.
  await check(env(), MONDAY + D + 7.9 * H)
  assert.equal(posted.length, 2)
  await check(env(), MONDAY + D + 8 * H)
  assert.equal(posted.length, 3)
  assert.equal(posted[2].title, "2 alerts from quiet hours")
  assert.equal(posted[2].message, "• Lag: 1: A world lags.\n• Lag: 1: A world lags.")
  const rows = await sent()
  const digest = rows.at(-1)
  assert.deepEqual([digest.rule, digest.rule_name, digest.status], [null, "After quiet hours", "sent"])
  assert.equal(rows.filter((s) => s.status === "grouped").length, 2)
  assert.equal(rows.filter((s) => s.status === "queued").length, 0)

  // With urgent not allowed through, it waits like the rest.
  await settings({ quiet: { from: "23:00", to: "08:00" }, urgent: false, cap: 50, tz: "Asia/Kolkata", paused: null })
  await fresh(urgent)
  await check(env(), MONDAY + D + 23.5 * H)
  assert.equal(posted.filter((p) => p.title === "Urgent: 1").length, 1)
})

test("quiet hours follow the time zone in Settings", async () => {
  await lagRule()
  // 23:30 in India is 18:00 in London: not quiet there.
  await settings({ quiet: { from: "23:00", to: "08:00" }, urgent: true, cap: 50, tz: "Europe/London", paused: null })
  await check(env(), MONDAY + 23.5 * H)
  assert.equal(posted.length, 1)
})

test("a schedule follows the time zone in Settings", async () => {
  await settings({ quiet: null, urgent: true, cap: 50, tz: "Europe/London", paused: null })
  await db.prepare("UPDATE rules SET enabled = 1, state = ? WHERE id = 2").bind(JSON.stringify({ since: MONDAY + D })).run()
  // 21:00 in London on Monday is 21:00 UTC (02:30 on Tuesday in India).
  const nine = Date.UTC(2026, 11, 14, 21) / 1000
  await check(env(), nine - 300)
  assert.equal(posted.length, 0)
  await check(env(), nine + 300)
  assert.deepEqual(posted.map((p) => p.title), ["Today in Oreyard"])
})

test("a rule's own limits: so many an hour or a day, and a cool-down", async () => {
  await settings({ quiet: null, urgent: true, cap: 50, tz: "Asia/Kolkata", paused: null })
  const hourly = await lagRule({ name: "Hourly", limits: { hour: 1 } })
  const calm = await lagRule({ name: "Calm", limits: { cooldown: 6 } })
  await check(env(), MONDAY + 10 * H)
  await Promise.all([fresh(hourly), fresh(calm)])
  await check(env(), MONDAY + 10.5 * H)
  const held = (await sent()).filter((s) => s.status === "held")
  assert.deepEqual(held.map((s) => [s.rule_name, s.error]).sort(), [["Calm", "not again within 6 h"], ["Hourly", "at most 1 an hour"]])
  await Promise.all([fresh(hourly), fresh(calm)])
  await check(env(), MONDAY + 11.1 * H)
  // The hour has passed; six haven't.
  assert.deepEqual(posted.map((p) => p.title), ["Hourly: 1", "Calm: 1", "Hourly: 1"])
})

test("snoozed rules and a pause hold messages back, and see what happens meanwhile", async () => {
  await settings({ quiet: null, urgent: true, cap: 50, tz: "Asia/Kolkata", paused: null })
  const lag = await lagRule()
  await db.prepare("UPDATE rules SET snoozed = ? WHERE id = ?").bind(MONDAY + 12 * H, lag).run()
  await check(env(), MONDAY + 10 * H)
  assert.equal(posted.length, 0)
  assert.deepEqual((await sent()).map((s) => [s.status, s.error]), [["held", "snoozed until 12:00"]])
  // It still saw the lag, so waking up isn't news.
  await check(env(), MONDAY + 12.5 * H)
  assert.equal(posted.length, 0)

  await fresh(lag)
  await settings({ quiet: null, urgent: true, cap: 50, tz: "Asia/Kolkata", paused: true })
  await check(env(), MONDAY + 13 * H)
  assert.equal(posted.length, 0)
  assert.equal((await sent()).at(-1).error, "everything is paused")
})

test("a pause keeps what quiet hours held until it ends", async () => {
  await lagRule()
  await check(env(), MONDAY + 23.5 * H)
  await settings({ quiet: { from: "23:00", to: "08:00" }, urgent: true, cap: 50, tz: "Asia/Kolkata", paused: MONDAY + D + 9 * H })
  await check(env(), MONDAY + D + 8.5 * H)
  assert.equal(posted.length, 0)
  await check(env(), MONDAY + D + 9 * H)
  assert.deepEqual(posted.map((p) => p.title), ["Lag: 1"])
})

const sign = (time, body, secret = SECRET) => `sha256=${createHmac("sha256", secret).update(`${time}.${body}`).digest("hex")}`
const send = (body, { time = MONDAY, signature, at = MONDAY, more = {} } = {}) => {
  const text = typeof body === "string" ? body : JSON.stringify(body)
  return hook(
    new Request("https://oreyard.test/m/hook", { method: "POST", headers: { "x-oreyard-time": String(time), "x-oreyard-signature": signature ?? sign(time, text) }, body: text }),
    env(more),
    at,
  )
}
const failedRun = { kind: "run-failed", repo: "oreyard/oreyard-site", title: "deploy", branch: "main", url: "https://github.com/oreyard/oreyard-site/actions/runs/1" }

test("the hook keeps news only when it's signed, fresh and new", async () => {
  assert.equal((await send(failedRun)).status, 202)
  assert.deepEqual(await (await send(failedRun)).json(), { kept: false })
  assert.equal((await send(failedRun, { signature: sign(MONDAY, JSON.stringify(failedRun), "wrong") })).status, 401)
  // Signed, but changed on the way.
  assert.equal((await send(JSON.stringify({ ...failedRun, title: "x" }), { signature: sign(MONDAY, JSON.stringify(failedRun)) })).status, 401)
  assert.equal((await send(failedRun, { time: MONDAY - 600 })).status, 401)
  assert.equal((await send({ ...failedRun, url: "https://evil.example/run" }, { time: MONDAY + 1 })).status, 400)
  assert.equal((await send({ ...failedRun, kind: "anything" }, { time: MONDAY + 2 })).status, 400)
  assert.equal((await send(failedRun, { more: { HOOK_SECRET: undefined } })).status, 503)
  const kept = (await db.prepare("SELECT kind, repo, title, branch, url FROM outside").all()).results
  assert.deepEqual(kept, [{ kind: "run-failed", repo: "oreyard/oreyard-site", title: "deploy", branch: "main", url: failedRun.url }])
})

test("GitHub news reaches the phone: the failed run, with a button to it", async () => {
  await settings({ quiet: null, urgent: true, cap: 50, tz: "Asia/Kolkata", paused: null })
  await db.prepare("UPDATE rules SET enabled = 1 WHERE id = 5").run()
  // The first check only marks where it starts.
  await check(env(), MONDAY + 10 * H)
  await send(failedRun, { time: MONDAY + 10 * H + 60, at: MONDAY + 10 * H + 60 })
  await check(env(), MONDAY + 10 * H + 300)
  assert.equal(posted.length, 1)
  assert.equal(posted[0].title, "Failed: oreyard/oreyard-site deploy (main)")
  assert.equal(posted[0].click, failedRun.url)
  assert.deepEqual(posted[0].actions, [{ action: "view", label: "Open the run", url: failedRun.url }])
})

test("a test of a GitHub rule, with no news behind it, opens the panel instead", async () => {
  const rule = { name: "Releases", watch: { metric: "hook.released", window: "today" }, send: { when: "each" }, message: { title: "Released: {list}", text: "x", click: "{url}", buttons: [{ label: "Open", url: "{url}" }] } }
  const answer = await admin(new Request("http://localhost/admin/api/rules/test", { method: "POST", headers: { origin: "http://localhost" }, body: JSON.stringify(rule) }), { ADMIN_DEV_EMAIL: "o@x.test", VISITS: db })
  assert.equal(answer.status, 200)
  assert.equal(posted[0].click, "https://oreyard.suraniharsh.com/admin/alerts")
  assert.deepEqual(posted[0].actions, [])
})

const call = (path, method = "GET", body) =>
  admin(new Request(`http://localhost/admin/api/${path}`, { method, headers: { origin: "http://localhost" }, body: body === undefined ? undefined : JSON.stringify(body) }), {
    ADMIN_DEV_EMAIL: "o@x.test",
    VISITS: db,
    HOOK_SECRET: SECRET,
  })

test("the panel saves settings, pauses, snoozes, and sees the GitHub hook", async () => {
  let list = await (await call("alerts")).json()
  assert.deepEqual(list.settings, { quiet: { from: "23:00", to: "08:00" }, urgent: true, cap: 50, tz: "Asia/Kolkata", paused: null })
  assert.deepEqual(list.hook, { set: true, last: null })

  assert.equal((await call("alerts/pause", "POST", { until: true })).status, 200)
  assert.equal((await call("alerts/settings", "PUT", { quiet: null, urgent: false, cap: 20, tz: "Europe/Berlin" })).status, 200)
  list = await (await call("alerts")).json()
  // Saving settings keeps the pause.
  assert.deepEqual(list.settings, { quiet: null, urgent: false, cap: 20, tz: "Europe/Berlin", paused: true })
  assert.equal((await call("alerts/pause", "POST", { until: null })).status, 200)
  assert.equal((await call("alerts/settings", "PUT", { quiet: null, urgent: false, cap: 20, tz: "Nowhere/Else" })).status, 400)

  const until = Math.floor(Date.now() / 1000) + H
  assert.equal((await call("rules/1/snooze", "POST", { until })).status, 200)
  list = await (await call("alerts")).json()
  assert.equal(list.rules.find((r) => r.id === 1).snoozed, until)
  assert.equal((await call("rules/1/snooze", "POST", { until: true })).status, 400)
  assert.equal((await call("rules/99/snooze", "POST", { until: null })).status, 404)
  // Changing a snoozed rule keeps the snooze; its limits are saved.
  const rule = list.rules.find((r) => r.id === 1)
  await call("rules/1", "PUT", { ...rule, limits: { ...rule.limits, day: 3 } })
  const row = await db.prepare("SELECT snoozed, limits FROM rules WHERE id = 1").first()
  assert.equal(row.snoozed, until)
  assert.equal(JSON.parse(row.limits).day, 3)

  await send(failedRun, { time: Math.floor(Date.now() / 1000), at: Math.floor(Date.now() / 1000) })
  list = await (await call("alerts")).json()
  assert.equal(list.hook.last.repo, "oreyard/oreyard-site")
})

test("the GitHub rules are added even when ids 5 and 6 are taken by rules made in the panel", async () => {
  for (const table of ["rules", "alert_settings", "outside"]) await db.prepare(`DROP TABLE IF EXISTS ${table}`).run()
  await db.prepare("ALTER TABLE sent DROP COLUMN release").run()
  await db.prepare("ALTER TABLE sent DROP COLUMN via").run()
  await db.prepare("DROP INDEX IF EXISTS sent_rule").run()
  const run = async (file) => {
    const sql = readFileSync(new URL(`./migrations/${file}`, import.meta.url), "utf8").replace(/^\s*--.*$/gm, "")
    for (const statement of sql.split(";").map((s) => s.trim()).filter(Boolean)) await db.prepare(statement).run()
  }
  await db.prepare("DROP TABLE IF EXISTS sent").run()
  await run("0004_alerts.sql")
  await db.prepare("INSERT INTO rules (id, name, watch, send, message, created) VALUES (5, 'Mine', '{}', '{}', '{}', 0), (6, 'Mine too', '{}', '{}', '{}', 0)").run()
  await run("0005_calm.sql")
  const names = (await db.prepare("SELECT name FROM rules ORDER BY id").all()).results.map((r) => r.name)
  assert.deepEqual(names.slice(4), ["Mine", "Mine too", "A GitHub run failed", "New release"])
})

test("messages and news older than 13 months are deleted", async () => {
  const at = MONDAY + 400 * D
  await db.prepare("INSERT INTO sent (at, rule_name, title, text, status) VALUES (?, 'old', 't', 't', 'sent'), (?, 'new', 't', 't', 'sent')").bind(MONDAY, at - D).run()
  await db.prepare("INSERT INTO outside (at, kind, repo, title, url, sig) VALUES (?, 'released', 'r', 't', 'u', 'a'), (?, 'released', 'r', 't', 'u', 'b')").bind(MONDAY, at - D).run()
  await forgetOld(db, at)
  assert.deepEqual((await db.prepare("SELECT rule_name FROM sent").all()).results, [{ rule_name: "new" }])
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM outside").first()).n, 1)
})
