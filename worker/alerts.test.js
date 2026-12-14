// `npm test`. The admin panel's alerts (worker/rules.js, worker/alerts.js, worker/alert-api.js), on a
// real D1 database made by Miniflare with the tables of worker/migrations. ntfy is played by a fake
// `fetch` that writes down what it was sent.

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { after, afterEach, before, beforeEach, test } from "node:test"
import { Miniflare, convertV4MiniflareOptions } from "miniflare"

import { admin } from "./admin.js"
import { check, evaluate, linkFor, reader, spanOf } from "./alerts.js"
import { lastDue } from "./clock.js"
import { masked, readDestination, readRule, render } from "./rules.js"

// Monday 14 Dec 2026, 00:00 in India.
const MONDAY = Date.UTC(2026, 11, 13, 18, 30) / 1000
const H = 3600
const D = 86400

let mf, db
const migrate = async () => {
  for (const file of ["0001_visitors.sql", "0002_hits.sql", "0003_goals.sql", "0004_alerts.sql", "0005_calm.sql"]) {
    const sql = readFileSync(new URL(`./migrations/${file}`, import.meta.url), "utf8").replace(/^\s*--.*$/gm, "")
    for (const statement of sql.split(";").map((s) => s.trim()).filter(Boolean)) await db.prepare(statement).run()
  }
}
before(async () => {
  mf = new Miniflare(convertV4MiniflareOptions({
    modules: true,
    script: "export default { fetch() { return new Response('') } }",
    compatibilityDate: "2026-12-01",
    d1Databases: ["VISITS"],
  }))
  db = await mf.getD1Database("VISITS")
})
after(() => mf.dispose())

// ntfy: every message sent, and what it answers (200 unless a test says otherwise).
let posted, ntfyAnswers
const realFetch = globalThis.fetch
beforeEach(async () => {
  for (const table of ["hits", "goals", "funnels", "rules", "destinations", "sent", "alert_settings", "outside"]) await db.prepare(`DROP TABLE IF EXISTS ${table}`).run()
  await migrate()
  posted = []
  ntfyAnswers = []
  globalThis.fetch = async (url, init) => {
    posted.push({ url: String(url), headers: init.headers, body: JSON.parse(init.body) })
    const status = ntfyAnswers.shift() ?? 200
    if (status === "down") throw new Error("connection refused")
    return new Response(status === 200 ? "{}" : "limit reached", { status })
  }
})
afterEach(() => {
  globalThis.fetch = realFetch
})

const hex = (n) => n.toString(16).padStart(32, "0")
const hit = (at, visitor, visitNo, more = {}) => ({
  at, visitor: hex(visitor), visit: hex(visitNo), path: "/", referrer: null, utm_source: null, utm_medium: null, utm_campaign: null,
  country: "IN", region: "Gujarat", city: "Ahmedabad", browser: "Chrome", os: "Windows", device: "computer", language: "en-IN", name: null, data: null,
  ...more,
})
async function put(...hits) {
  await db.batch(hits.map((h) => db.prepare("INSERT INTO hits VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(
    h.at, h.visitor, h.visit, h.path, h.referrer, h.utm_source, h.utm_medium, h.utm_campaign, h.country, h.region, h.city,
    h.browser, h.os, h.device, h.language, h.name, h.data === null ? null : JSON.stringify(h.data),
  )))
}

/** The counter Worker: `numbers` says what it answers; `asked` keeps what it was asked. */
const counter = (numbers = {}, asked = []) => ({
  read: async (span) => {
    asked.push(span)
    if (span.unit === "hour") return { chart: numbers.hours ?? [] }
    return {
      live: { pcs: 2, servers: 1, players: 3, lagging: numbers.lagging ?? 0 },
      now: { active: numbers.active ?? 5, new: numbers.new ?? 0, started: 7, joined: 1, downloads: 12 },
      before: { active: 4, new: 2, started: 3, joined: 0, downloads: 9 },
      places: numbers.places ?? [],
    }
  },
})

/** A rule as the panel would send it, with the parts a test cares about changed. */
const rule = (watch, send, more = {}) => {
  const checked = readRule({
    name: "Test rule",
    watch: { filters: [], match: "all", ...watch },
    send,
    message: { title: "{value} {metric}", text: "{period}", priority: 3, tags: [], buttons: [] },
    ...more,
  })
  assert.equal(typeof checked, "object", `refused: ${checked}`)
  return { ...checked, id: 1, created: MONDAY }
}

const env = (numbers) => ({ VISITS: db, COUNTER: counter(numbers), NTFY_TOKEN: "tk_test" })
const run = (r, state, at, numbers) => evaluate(r, state, at, reader(env(numbers), at))
const addDestination = (name = "Phone", server = "https://ntfy.sh", topic = "oreyard-test-topic-123") =>
  db.prepare("INSERT INTO destinations (name, server, topic, created) VALUES (?, ?, ?, 0) RETURNING id").bind(name, server, topic).first()

test("the ready-made rules are all ones the panel could have made", async () => {
  const rows = (await db.prepare("SELECT * FROM rules ORDER BY id").all()).results
  assert.deepEqual(rows.map((r) => r.name), ["Goal: 20 PCs this week", "Daily summary", "Visitor spike", "Something looks broken", "A GitHub run failed", "New release"])
  for (const row of rows) {
    const asSent = { name: row.name, watch: JSON.parse(row.watch), send: JSON.parse(row.send), message: JSON.parse(row.message), destinations: [], limits: JSON.parse(row.limits) }
    const checked = readRule(asSent)
    assert.equal(typeof checked, "object", `${row.name}: ${checked}`)
    // Kept exactly as the panel would save it, so "did what to watch change?" compares like with like.
    assert.equal(JSON.stringify(checked.watch), row.watch, row.name)
    assert.equal(JSON.stringify(checked.send), row.send, row.name)
    assert.equal(JSON.stringify(checked.message), row.message, row.name)
    assert.equal(JSON.stringify(checked.limits), row.limits, row.name)
  }
})

test("a rule is refused unless every part of it makes sense", () => {
  const good = { name: "x", watch: { metric: "site.visitors", window: "1h", filters: [] }, send: { when: "above", value: 5 }, message: { title: "t", text: "x" } }
  assert.equal(typeof readRule(good), "object")
  const bad = (change) => readRule({ ...good, ...change })
  assert.equal(bad({ name: " " }), "bad-name")
  assert.equal(bad({ watch: { metric: "site.nothing", window: "1h" } }), "bad-metric")
  // The app's numbers come in whole days.
  assert.equal(bad({ watch: { metric: "app.active", window: "1h" } }), "bad-window")
  assert.equal(bad({ watch: { metric: "app.active", window: "7d", filters: [{ field: "country", op: "is", value: "IN" }] } }), "bad-filters")
  assert.equal(bad({ watch: { metric: "site.visitors", window: "1h", filters: [{ field: "nope", op: "is", value: "IN" }] } }), "bad-filters")
  assert.equal(bad({ watch: { metric: "app.active", window: "today" }, send: { when: "usual", direction: "above", percent: 100 } }), "bad-usual")
  assert.equal(bad({ watch: { metric: "app.active", window: "7d" }, send: { when: "each" } }), "bad-each")
  assert.equal(bad({ send: { when: "reaches", target: 10, step: 20 } }), "bad-when")
  const daily = { metric: "site.visitors", window: "today" }
  assert.equal(bad({ watch: daily, send: { when: "schedule", every: "day", time: "25:00", metrics: ["app.active"] } }), "bad-schedule")
  assert.equal(bad({ watch: daily, send: { when: "schedule", every: "day", time: "21:00", metrics: [] } }), "bad-schedule")
  // A summary counts over whole days, whatever its first number allows.
  assert.equal(bad({ send: { when: "schedule", every: "day", time: "21:00", metrics: ["site.visitors"] } }), "bad-window")
  assert.equal(bad({ message: { title: "t", text: "x".repeat(2001) } }), "bad-message")
  assert.equal(bad({ message: { title: "t", text: "x", priority: 6 } }), "bad-message")
  assert.equal(bad({ message: { title: "t", text: "x", tags: ["Not OK"] } }), "bad-tags")
  assert.equal(bad({ message: { title: "t", text: "x", click: "http://example.com" } }), "bad-link")
  const button = { label: "Open", url: "{link}" }
  assert.equal(bad({ message: { title: "t", text: "x", buttons: [button, button, button, button] } }), "bad-buttons")
  assert.equal(bad({ message: { title: "t", text: "x", buttons: [{ label: "Open", url: "javascript:alert(1)" }] } }), "bad-buttons")
  assert.equal(bad({ destinations: ["1"] }), "bad-destinations")
})

test("a destination needs a topic ntfy accepts, and is only ever shown masked", () => {
  assert.deepEqual(readDestination({ name: " Phone ", topic: "oreyard-abc_123" }), { name: "Phone", server: "https://ntfy.sh", topic: "oreyard-abc_123" })
  assert.equal(readDestination({ name: "Own", server: "https://ntfy.example.com/", topic: "a" }).server, "https://ntfy.example.com")
  assert.equal(readDestination({ name: "Local", server: "http://localhost:8080", topic: "a" }).server, "http://localhost:8080")
  assert.equal(readDestination({ name: "Plain", server: "http://ntfy.example.com", topic: "a" }), "bad-server")
  assert.equal(readDestination({ name: "Bad", topic: "has space" }), "bad-topic")
  assert.equal(readDestination({ name: "Long", topic: "x".repeat(65) }), "bad-topic")
  assert.equal(masked("oreyard-secret-topic"), "ore••••ic")
  assert.equal(masked("short"), "••••")
  assert.equal(render("{value} of {target}, {nope}", { value: 3, target: 20 }), "3 of 20, {nope}")
})

test("windows and schedules are India's days and times", () => {
  const tuesdayNoon = MONDAY + D + 12 * H
  assert.deepEqual(spanOf("today", tuesdayNoon), { from: MONDAY + D, to: tuesdayNoon, before: { from: MONDAY, to: MONDAY + 12 * H } })
  assert.deepEqual(spanOf("7d", tuesdayNoon), { from: MONDAY - 5 * D, to: MONDAY + 2 * D, before: { from: MONDAY - 12 * D, to: MONDAY - 5 * D } })
  assert.equal(spanOf("week", tuesdayNoon).from, MONDAY)
  assert.equal(spanOf("month", tuesdayNoon).from, Date.UTC(2026, 10, 30, 18, 30) / 1000)
  assert.deepEqual(spanOf("1h", tuesdayNoon), { from: tuesdayNoon - H, to: tuesdayNoon, before: { from: tuesdayNoon - 2 * H, to: tuesdayNoon - H } })

  const at21 = MONDAY + D + 21 * H
  assert.equal(lastDue({ every: "day", time: "21:00" }, at21), at21)
  assert.equal(lastDue({ every: "day", time: "21:00" }, at21 - 60), at21 - D)
  // Weekly on Monday (1) at 09:30; it's Tuesday.
  assert.equal(lastDue({ every: "week", time: "09:30", weekday: 1 }, at21), MONDAY + 9.5 * H)
  assert.equal(lastDue({ every: "week", time: "09:30", weekday: 2 }, MONDAY + D + 9 * H), MONDAY + D + 9.5 * H - 7 * D)
  assert.equal(lastDue({ every: "month", time: "08:00", monthday: 1 }, at21), Date.UTC(2026, 11, 1, 2, 30) / 1000)
  assert.equal(lastDue({ every: "month", time: "08:00", monthday: 20 }, at21), Date.UTC(2026, 10, 20, 2, 30) / 1000)
})

test("tapping a message opens the panel's page for it, with its range and filters", () => {
  assert.equal(linkFor({ metric: "app.active", window: "7d", filters: [] }), "https://oreyard.suraniharsh.com/admin/app?range=7d")
  assert.equal(linkFor({ metric: "site.visitors", window: "1h", filters: [] }), "https://oreyard.suraniharsh.com/admin/website/realtime")
  assert.equal(
    linkFor({ metric: "site.event.download", window: "today", filters: [{ field: "country", op: "is", value: "IN" }], match: "all" }),
    "https://oreyard.suraniharsh.com/admin/website/events?range=today&f=country%3Ais%3AIN&event=download",
  )
})

test("reaches: once at each step on the way, and again only if asked to", async () => {
  const steps = rule({ metric: "app.active", window: "7d" }, { when: "reaches", target: 20, step: 5 })
  let state = {}
  const fired = []
  for (const [i, active] of [3, 7, 9, 12, 21, 25, 15, 22].entries()) {
    const at = MONDAY + i * H
    const result = await run(steps, state, at, { active })
    if (result.fire) fired.push(active)
    state = result.state
  }
  // 7 passes 5, 12 passes 10, 21 reaches 20; falling to 15 and back isn't news.
  assert.deepEqual(fired, [7, 12, 21])

  const again = rule({ metric: "app.active", window: "7d" }, { when: "reaches", target: 20, again: true })
  state = {}
  fired.length = 0
  for (const [i, active] of [21, 25, 15, 22].entries()) {
    const result = await run(again, state, MONDAY + i * H, { active })
    if (result.fire) fired.push(active)
    state = result.state
  }
  assert.deepEqual(fired, [21, 22])
})

test("above and below send when the line is crossed, not at every check", async () => {
  const lag = rule({ metric: "app.live.lagging", window: "now" }, { when: "above", value: 0 })
  let state = {}
  const fired = []
  for (const [i, lagging] of [0, 1, 2, 0, 1].entries()) {
    const result = await run(lag, state, MONDAY + i * 300, { lagging })
    if (result.fire) fired.push(i)
    state = result.state
  }
  assert.deepEqual(fired, [1, 4])
})

test("hours of silence: none while nobody used the app this week, else since the last PC reported", async () => {
  const silent = rule({ metric: "app.silent", window: "now" }, { when: "above", value: 24 })
  const at = MONDAY + 2 * D
  const hours = [{ at: at - 30 * H, pcs: 2 }, { at: at - 29 * H, pcs: 0 }]
  const quiet = await run(silent, {}, at, { active: 3, hours })
  assert.equal(quiet.numbers.value, 29)
  assert.equal(quiet.fire, true)
  const nobody = await run(silent, {}, at, { active: 0, hours })
  assert.equal(nobody.numbers.value, null)
  assert.equal(nobody.fire, false)
})

test("against usual: the last hour against the same hour on the days before", async () => {
  const at = MONDAY + 7 * D + 15 * H
  // Two visitors in that hour on each of the 7 days before, then 9 in the last hour, then a quiet hour.
  const usual = []
  for (let day = 1; day <= 7; day++) usual.push(hit(at - day * D - 1800, 100 + day, 100 + day), hit(at - day * D - 1700, 200 + day, 200 + day))
  const now = Array.from({ length: 9 }, (_, i) => hit(at - 600 - i, 300 + i, 300 + i))
  await put(...usual, ...now)
  const spike = rule({ metric: "site.visitors", window: "1h" }, { when: "usual", direction: "above", percent: 200, least: 5, days: 7 })
  const result = await run(spike, {}, at)
  assert.deepEqual(result.numbers, { value: 9, before: 0, usual: 2 })
  assert.equal(result.fire, true)
  assert.equal(result.fill.usual, "2")
  // Still above at the next check: no second message.
  assert.equal((await run(spike, result.state, at + 300)).fire, false)
  // Not enough people to count as a spike, however unusual.
  const small = rule({ metric: "site.visitors", window: "1h" }, { when: "usual", direction: "above", percent: 200, least: 10, days: 7 })
  assert.equal((await run(small, {}, at)).fire, false)
})

test("each new one: grouped into one message per check, never from before the rule's first check", async () => {
  const each = rule({ metric: "site.event.download", window: "today" }, { when: "each" })
  const at = MONDAY + 10 * H
  await put(hit(at - 2 * H, 1, 1, { name: "download", data: { os: "linux" } }))
  // The first check only marks where it starts.
  const first = await run(each, {}, at)
  assert.equal(first.fire, false)
  await put(
    hit(at + 60, 2, 2, { name: "download", data: { os: "windows" }, country: "US" }),
    hit(at + 120, 3, 3, { name: "download", data: { os: "linux" } }),
    hit(at + 130, 3, 3, { name: "copy" }),
  )
  const second = await run(each, first.state, at + 300)
  assert.equal(second.fire, true)
  assert.equal(second.fill.count, 2)
  assert.equal(second.fill.list, "US windows, IN linux")
  assert.equal((await run(each, second.state, at + 600)).fire, false)
  // A rule that was off for hours looks back one hour at most.
  await put(hit(at + 1000, 6, 6, { name: "download", data: { os: "linux" } }))
  const late = await run(each, { since: at + 1000 - 2 * H }, at + 1000 + 2 * H)
  assert.equal(late.fill.count, 0)

  // New visits: one that only goes on from before the last check isn't new.
  const visits = rule({ metric: "site.visits", window: "today" }, { when: "each" })
  await put(hit(at + 3000, 4, 4), hit(at + 3200, 4, 4), hit(at + 3250, 5, 5, { country: "DE" }))
  const v1 = await run(visits, {}, at + 3100 + 30)
  const v2 = await run(visits, v1.state, at + 3400)
  assert.equal(v2.fill.count, 1)
  assert.equal(v2.fill.list, "DE")

  // New PCs come from the counter: today's count against the last check's, with their countries.
  const pcs = rule({ metric: "app.new", window: "today" }, { when: "each" })
  const p1 = await run(pcs, {}, at, { new: 2, places: [{ country: "IN", new: 2 }] })
  assert.equal(p1.fire, false)
  const p2 = await run(pcs, p1.state, at + 300, { new: 5, places: [{ country: "IN", new: 3 }, { country: "US", new: 2 }] })
  assert.equal(p2.fire, true)
  assert.equal(p2.fill.count, 3)
  assert.equal(p2.fill.list, "IN, US, US")
  // A new day starts from 0.
  const p3 = await run(pcs, p2.state, MONDAY + D + 60, { new: 1, places: [{ country: "IN", new: 1 }] })
  assert.equal(p3.fill.count, 1)
})

test("a summary on a schedule: once when it's due, with the numbers picked, in their order", async () => {
  const summary = rule({ metric: "app.active", window: "today" }, { when: "schedule", every: "day", time: "21:00", metrics: ["app.active", "site.visitors"] }, {
    message: { title: "Today", text: "{list}" },
  })
  const nine = MONDAY + 21 * H
  assert.equal((await run(summary, {}, nine - 300, { active: 6 })).fire, false)
  const due = await run(summary, {}, nine + 120, { active: 6 })
  assert.equal(due.fire, true)
  assert.equal(due.fill.list, "PCs that opened Oreyard: 6 (+50%)\nWebsite visitors: 0")
  assert.equal((await run(summary, due.state, nine + 420, { active: 6 })).fire, false)
  assert.equal((await run(summary, due.state, nine + D, { active: 6 })).fire, true)
})

test("the 5-minute check sends to ntfy, writes everything down, and tries a failed send once more", async () => {
  // Nothing is checked before there's somewhere to send to.
  await check(env({ active: 25 }), MONDAY + 10 * H)
  assert.equal(posted.length, 0)
  assert.equal((await db.prepare("SELECT state FROM rules WHERE id = 1").first()).state, "{}")

  const phone = await addDestination()
  await addDestination("Own server", "https://ntfy.example.com", "quiet-log")
  // Only the goal rule, and only to the phone.
  await db.prepare("UPDATE rules SET enabled = 0 WHERE id != 1").run()
  await db.prepare("UPDATE rules SET destinations = ? WHERE id = 1").bind(JSON.stringify([phone.id])).run()
  ntfyAnswers = [429]
  await check(env({ active: 25 }), MONDAY + 10 * H)
  assert.equal(posted.length, 1)
  const [sent] = posted
  assert.equal(sent.url, "https://ntfy.sh/")
  assert.equal(sent.headers.authorization, "Bearer tk_test")
  assert.deepEqual(
    { ...sent.body, message: undefined },
    {
      topic: "oreyard-test-topic-123",
      title: "25 PCs this week",
      message: undefined,
      priority: 4,
      tags: ["tada"],
      click: "https://oreyard.suraniharsh.com/admin/app?range=7d",
      icon: "https://oreyard.suraniharsh.com/icon-192.png",
      actions: [],
    },
  )
  assert.equal(sent.body.message, "25 of 20 PCs opened Oreyard in the last 7 days.")
  let rows = (await db.prepare("SELECT * FROM sent").all()).results
  assert.equal(rows.length, 1)
  assert.equal(rows[0].status, "failed")
  assert.match(rows[0].error, /429/)
  assert.deepEqual(JSON.parse(rows[0].numbers), { value: 25, before: 4 })

  // The next check: the goal isn't news again, but the failed message gets its second try.
  await check(env({ active: 26 }), MONDAY + 10 * H + 300)
  assert.equal(posted.length, 2)
  rows = (await db.prepare("SELECT status, tries, error FROM sent").all()).results
  assert.deepEqual(rows, [{ status: "sent", tries: 2, error: null }])

  // The token is ntfy.sh's: it never goes to another server.
  await db.prepare("UPDATE rules SET destinations = '[]', state = '{}' WHERE id = 1").run()
  await check(env({ active: 25 }), MONDAY + 11 * H)
  const other = posted.find((p) => p.url === "https://ntfy.example.com/")
  assert.equal(other.body.topic, "quiet-log")
  assert.equal(other.headers.authorization, undefined)
})

test("a rule that fails is written down, and the others still run", async () => {
  await addDestination()
  await db.prepare("UPDATE rules SET enabled = 0 WHERE id NOT IN (1, 4)").run()
  const broken = { VISITS: db, COUNTER: { read: async () => { throw new Error("counter down") } } }
  await check(broken, MONDAY + 10 * H)
  const state = JSON.parse((await db.prepare("SELECT state FROM rules WHERE id = 1").first()).state)
  assert.equal(state.error, "counter down")
  // Fixed: the error goes away.
  await check(env({ active: 3 }), MONDAY + 12 * H)
  assert.equal(JSON.parse((await db.prepare("SELECT state FROM rules WHERE id = 1").first()).state).error, undefined)
})

test("no more than the daily cap, whatever the rules say", async () => {
  await addDestination()
  await db.prepare("UPDATE rules SET enabled = 0").run()
  const at = MONDAY + 10 * H
  await db.batch(Array.from({ length: 50 }, () => db.prepare("INSERT INTO sent (at, rule_name, title, text, status) VALUES (?, 'x', 't', 't', 'sent')").bind(at - H)))
  await db.prepare("UPDATE rules SET enabled = 1, state = '{}' WHERE id = 1").run()
  await check(env({ active: 25 }), at)
  assert.equal(posted.length, 0)
  const held = await db.prepare("SELECT status, error FROM sent WHERE rule = 1").first()
  assert.deepEqual(held, { status: "held", error: "over the daily cap of 50" })
})

const call = (path, method = "GET", body, more = {}) =>
  admin(
    new Request(`http://localhost/admin/api/${path}`, { method, headers: { origin: "http://localhost" }, body: body === undefined ? undefined : JSON.stringify(body) }),
    { ADMIN_DEV_EMAIL: "owner@oreyard.test", VISITS: db, COUNTER: counter({ active: 8 }), ...more },
  )

test("the panel makes, changes, tests and deletes destinations, and never sees a topic whole", async () => {
  const made = await call("destinations", "POST", { name: "Phone", topic: "oreyard-k3j4h5g6f7d8s9a0" })
  assert.equal(made.status, 201)
  const { id } = await made.json()
  let list = await (await call("alerts")).json()
  assert.deepEqual(list.destinations, [{ id, name: "Phone", server: "https://ntfy.sh", topic: "ore••••a0", created: list.destinations[0].created }])
  assert.equal(list.token, false)
  assert.equal(JSON.stringify(list).includes("k3j4h5g6"), false)

  // Renaming without sending the topic keeps it.
  assert.equal((await call(`destinations/${id}`, "PUT", { name: "Phone, loud" })).status, 200)
  const kept = await db.prepare("SELECT name, topic FROM destinations WHERE id = ?").bind(id).first()
  assert.deepEqual(kept, { name: "Phone, loud", topic: "oreyard-k3j4h5g6f7d8s9a0" })

  const tested = await (await call(`destinations/${id}/test`, "POST")).json()
  assert.deepEqual(tested, { sent: true, error: null })
  assert.equal(posted.at(-1).body.topic, "oreyard-k3j4h5g6f7d8s9a0")
  ntfyAnswers = ["down"]
  const failed = await (await call(`destinations/${id}/test`, "POST")).json()
  assert.equal(failed.sent, false)
  assert.match(failed.error, /connection refused/)

  assert.equal((await call("destinations", "POST", { name: "x", topic: "no spaces please" })).status, 400)
  assert.equal((await call(`destinations/${id}`, "DELETE")).status, 200)
  assert.equal((await call(`destinations/${id}`, "DELETE")).status, 404)
  // From another site: refused before anything else.
  const elsewhere = await admin(new Request("http://localhost/admin/api/destinations", { method: "POST", headers: { origin: "https://evil.example" }, body: "{}" }), { ADMIN_DEV_EMAIL: "o@x.test", VISITS: db })
  assert.equal(elsewhere.status, 403)
})

test("the panel makes and changes rules; a new 'what' or 'when' starts the rule afresh", async () => {
  const body = {
    name: "Downloads today",
    watch: { metric: "site.event.download", window: "today", filters: [{ field: "country", op: "is", value: "IN" }] },
    send: { when: "reaches", target: 10 },
    message: { title: "{value} downloads {period}", text: "Most from {top_source}", priority: 3, tags: ["arrow_down"], buttons: [{ label: "Open", url: "{link}" }] },
  }
  const made = await call("rules", "POST", body)
  assert.equal(made.status, 201)
  const { id } = await made.json()
  await db.prepare("UPDATE rules SET state = '{\"sent\":10,\"checked\":5}' WHERE id = ?").bind(id).run()

  // A new name or message keeps what it remembers.
  assert.equal((await call(`rules/${id}`, "PUT", { ...body, name: "Downloads in India" })).status, 200)
  assert.equal((await db.prepare("SELECT state FROM rules WHERE id = ?").bind(id).first()).state, '{"sent":10,"checked":5}')
  // A new target starts again.
  await call(`rules/${id}`, "PUT", { ...body, send: { when: "reaches", target: 20 } })
  assert.equal(JSON.parse((await db.prepare("SELECT state FROM rules WHERE id = ?").bind(id).first()).state).sent, undefined)
  // So does turning it back on.
  await db.prepare("UPDATE rules SET state = '{\"sent\":20}' WHERE id = ?").bind(id).run()
  await call(`rules/${id}`, "PUT", { ...body, send: { when: "reaches", target: 20 }, enabled: false })
  assert.equal((await db.prepare("SELECT state FROM rules WHERE id = ?").bind(id).first()).state, '{"sent":20}')
  await call(`rules/${id}`, "PUT", { ...body, send: { when: "reaches", target: 20 }, enabled: true })
  assert.equal(JSON.parse((await db.prepare("SELECT state FROM rules WHERE id = ?").bind(id).first()).state).sent, undefined)

  const list = await (await call("alerts")).json()
  const shown = list.rules.find((r) => r.id === id)
  assert.equal(shown.name, "Downloads today")
  assert.equal(shown.enabled, true)
  assert.equal(list.watch.find((m) => m.id === "site.event.download").group, "Website events")

  assert.equal((await call("rules", "POST", { ...body, send: { when: "each" }, watch: { metric: "app.active", window: "7d" } })).status, 400)
  assert.equal((await call(`rules/${id}`, "DELETE")).status, 200)
  assert.equal((await call(`rules/${id}`, "PUT", body)).status, 404)
})

test("the preview fills in today's numbers; 'Send a test now' sends them, marked as a test", async () => {
  const at = Math.floor(Date.now() / 1000)
  await put(hit(at - 600, 1, 1, { referrer: "reddit.com" }), hit(at - 500, 2, 2, { referrer: "reddit.com" }), hit(at - 400, 3, 3))
  const body = {
    name: "Visitors",
    watch: { metric: "site.visitors", window: "1h" },
    send: { when: "above", value: 100 },
    message: { title: "{value} visitors {period}", text: "Most from {top_source}, {top_country}", buttons: [{ label: "Open panel", url: "{link}" }] },
  }
  const preview = await (await call("rules/preview", "POST", body)).json()
  assert.equal(preview.title, "3 visitors in the last hour")
  assert.equal(preview.text, "Most from reddit.com, IN")
  assert.deepEqual(preview.buttons, [{ action: "view", label: "Open panel", url: "https://oreyard.suraniharsh.com/admin/website/realtime" }])
  assert.equal(posted.length, 0)

  // No destination yet: the test is held, and says why.
  const none = await (await call("rules/test", "POST", body)).json()
  assert.deepEqual(none.sent, [{ status: "held", error: "no destination yet" }])
  await addDestination()
  const sent = await (await call("rules/test", "POST", body)).json()
  assert.deepEqual(sent.sent, [{ destination: "Phone", status: "sent", error: null }])
  assert.equal(posted[0].body.title, "Test: 3 visitors in the last hour")
  assert.equal(posted[0].body.message, "Most from reddit.com, IN")
  const history = await (await call("alerts")).json()
  assert.deepEqual(history.sent.map((s) => [s.status, s.test]), [["sent", true], ["held", true]])
  assert.equal(history.sent[0].payload, undefined)
  // Older history, a page at a time.
  const older = await (await call(`sent?before=${history.sent[0].id}`)).json()
  assert.deepEqual(older.sent.map((s) => s.id), [history.sent[1].id])
})
