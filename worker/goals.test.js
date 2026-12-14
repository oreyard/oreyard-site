// `npm test`. Goals, funnels, the came-back grid and Home (worker/goals.js, worker/funnels.js,
// worker/website.js), on a real D1 database made by Miniflare with the tables of worker/migrations.

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { after, before, beforeEach, test } from "node:test"
import { Miniflare, convertV4MiniflareOptions } from "miniflare"

import { admin } from "./admin.js"
import { readFunnel } from "./funnels.js"
import { goals, readGoal } from "./goals.js"
import { readQuestion, retention } from "./website.js"

const TZ = 330
// Monday 14 Dec 2026, 00:00 in India.
const MONDAY = Date.UTC(2026, 11, 13, 18, 30) / 1000
const H = 3600
const D = 86400

let mf, db
const migrate = async () => {
  for (const file of ["0001_visitors.sql", "0002_hits.sql", "0003_goals.sql"]) {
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
beforeEach(async () => {
  for (const table of ["hits", "goals", "funnels"]) await db.prepare(`DROP TABLE IF EXISTS ${table}`).run()
  await migrate()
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
const ask = (search = "", span = { start: MONDAY, end: MONDAY + 7 * D, unit: "day" }) => readQuestion(new URLSearchParams(`tz=${TZ}&${search}`), span)

/** The counter Worker, answering with `active` = how many days were asked (so each read can be told apart). */
const counter = (asked = []) => ({
  read: async (span) => {
    asked.push(span)
    const days = span.start === null ? null : (span.end - span.start) / D
    return {
      live: { pcs: 2, servers: 1, players: 3, lagging: 0 },
      most: { pcs: 4 },
      now: { active: days ?? 99, new: 5, started: 7, joined: 1, minutes: 60, downloads: 12, daily: 3 },
      before: days === null ? null : { active: 4, new: 2, started: 3, joined: 0, minutes: 30, downloads: 9, daily: 1 },
    }
  },
})

test("the first goal and Umami's three funnels are there from the start", async () => {
  const [goal] = (await db.prepare("SELECT * FROM goals").all()).results
  assert.deepEqual([goal.name, goal.metric, goal.days, goal.target, goal.deadline], ["20 PCs this week", "app.active", 7, 20, "2027-01-31"])
  const funnels = (await db.prepare("SELECT name, steps FROM funnels ORDER BY id").all()).results
  assert.deepEqual(funnels.map((f) => [f.name, JSON.parse(f.steps).map((s) => s.value)]), [
    ["Home page to download", ["/", "download"]],
    ["Guides to download", ["/learn*", "download"]],
    ["Download page to download", ["/download", "download"]],
  ])
})

test("a goal is checked before it's kept", () => {
  const good = { name: " Downloads ", metric: "site.event.download", days: 30, target: 100, deadline: "2027-03-31" }
  assert.deepEqual(readGoal(good), { ...good, name: "Downloads" })
  assert.deepEqual(readGoal({ ...good, days: null, deadline: null }), { ...good, name: "Downloads", days: null, deadline: null })
  for (const [bad, error] of [
    [{ ...good, name: "" }, "bad-name"], [{ ...good, name: "x".repeat(81) }, "bad-name"], [{ ...good, metric: "site.event.nope" }, "bad-metric"],
    [{ ...good, metric: "toString" }, "bad-metric"], [{ ...good, days: 0 }, "bad-days"], [{ ...good, days: 1.5 }, "bad-days"],
    // The counter can count each PC once over 31 days at most.
    [{ ...good, metric: "app.active", days: 32 }, "bad-days"], [{ ...good, target: 0 }, "bad-target"], [{ ...good, target: "5" }, "bad-target"],
    [{ ...good, deadline: "2027-02-30" }, "bad-deadline"], [{ ...good, deadline: "31/01/2027" }, "bad-deadline"], [null, "bad-goal"],
  ]) {
    assert.equal(readGoal(bad), error, JSON.stringify(bad))
  }
  assert.equal(typeof readGoal({ ...good, metric: "app.active", days: null }), "object")
})

test("where each goal stands: the app's from the counter, the site's from its copy; reached once", async () => {
  const at = MONDAY + 12 * H
  await put(hit(at - H, 1, 1), hit(at - 2 * H, 2, 2, { name: "download" }), hit(at - 3 * D, 3, 3), hit(at - 10 * D, 4, 4))
  await db.prepare("INSERT INTO goals (name, metric, days, target, deadline, created) VALUES ('Visitors', 'site.visitors', 7, 3, NULL, 0), ('Downloads', 'site.event.download', NULL, 5, '2026-12-14', 0)").run()
  const asked = []
  const env = { VISITS: db, COUNTER: counter(asked) }
  const [pcs, visitors, downloads] = await goals(env, at)
  // 7 days to the end of today, India's.
  assert.deepEqual(asked, [{ start: MONDAY + D - 7 * D, end: MONDAY + D, unit: "day" }])
  assert.deepEqual([pcs.value, pcs.before, pcs.reached, pcs.left], [7, 4, null, 48])
  assert.deepEqual([visitors.value, visitors.before, visitors.reached], [3, 1, at])
  assert.deepEqual([downloads.value, downloads.before, downloads.left], [1, null, 0])
  // Reached stays the first time.
  const again = await goals(env, at + H)
  assert.equal(again[1].reached, at)
  const noCounter = await goals({ VISITS: db }, at)
  assert.deepEqual([noCounter[0].value, noCounter[0].error], [null, "no-counter"])
})

const send = (method, path, body, env) =>
  admin(new Request(`http://localhost/admin/api/${path}`, { method, headers: { origin: "http://localhost" }, body: body === undefined ? undefined : JSON.stringify(body) }), {
    ADMIN_DEV_EMAIL: "owner@oreyard.test",
    ...env,
  })

test("goals are made, changed and deleted from the panel; a new target starts over", async () => {
  const env = { VISITS: db, COUNTER: counter() }
  const made = await send("POST", "goals", { name: "Views", metric: "site.views", days: 7, target: 1, deadline: null }, env)
  assert.equal(made.status, 201)
  const { id } = await made.json()
  await put(hit(Math.floor(Date.now() / 1000) - 60, 1, 1))
  const list = await (await send("GET", "goals", undefined, env)).json()
  assert.ok(list.metrics.some((m) => m.id === "app.active" && m.most === 31))
  assert.ok(list.goals.find((g) => g.id === id).reached > 0)
  // Only the name: still reached. A new target: not yet.
  assert.equal((await send("PUT", `goals/${id}`, { name: "Page views", metric: "site.views", days: 7, target: 1 }, env)).status, 200)
  assert.ok((await db.prepare("SELECT reached FROM goals WHERE id = ?").bind(id).first()).reached > 0)
  await send("PUT", `goals/${id}`, { name: "Page views", metric: "site.views", days: 7, target: 50 }, env)
  assert.equal((await db.prepare("SELECT reached FROM goals WHERE id = ?").bind(id).first()).reached, null)
  assert.equal((await send("DELETE", `goals/${id}`, undefined, env)).status, 200)
  assert.equal((await send("DELETE", `goals/${id}`, undefined, env)).status, 404)
  for (const [method, path, body, status, error] of [
    ["POST", "goals", { name: "x", metric: "app.active", days: 40, target: 1 }, 400, "bad-days"],
    ["PUT", "goals/999", { name: "x", metric: "site.views", days: 7, target: 1 }, 404, "not-found"],
    ["POST", "goals/1", { name: "x" }, 404, "not-found"],
    ["POST", "funnels", { name: "x", steps: [{ type: "page", value: "/" }] }, 400, "bad-steps"],
  ]) {
    const answer = await send(method, path, body, env)
    assert.deepEqual([answer.status, await answer.json()], [status, { error }], `${method} ${path}`)
  }
  const raw = await admin(new Request("http://localhost/admin/api/goals", { method: "POST", headers: { origin: "http://localhost" }, body: "{" }), { ADMIN_DEV_EMAIL: "o@x.test", VISITS: db })
  assert.deepEqual(await raw.json(), { error: "bad-json" })
  const elsewhere = await admin(new Request("http://localhost/admin/api/goals", { method: "POST", headers: { origin: "https://evil.example" }, body: "{}" }), { ADMIN_DEV_EMAIL: "o@x.test", VISITS: db })
  assert.equal(elsewhere.status, 403)
})

test("a funnel is checked before it's kept", () => {
  const steps = [{ type: "page", value: "/learn*" }, { type: "event", value: "download" }]
  assert.deepEqual(readFunnel({ name: "Guides", steps }), { name: "Guides", steps })
  for (const bad of [
    { name: "", steps }, { name: "x", steps: steps.slice(0, 1) }, { name: "x", steps: Array(9).fill(steps[0]) },
    { name: "x", steps: [{ type: "page", value: "learn" }, steps[1]] }, { name: "x", steps: [{ type: "page", value: "/a*b" }, steps[1]] },
    { name: "x", steps: [{ type: "page", value: "/?q=1" }, steps[1]] }, { name: "x", steps: [steps[0], { type: "event", value: "Download!" }] },
    { name: "x", steps: [steps[0], { type: "click", value: "x" }] },
  ]) {
    assert.equal(typeof readFunnel(bad), "string", JSON.stringify(bad))
  }
})

test("funnels count visits that took each step after the one before", async () => {
  await put(
    // Home, then a download: both steps.
    hit(MONDAY + H, 1, 1), hit(MONDAY + H + 30, 1, 1, { name: "download" }),
    // A download, then home: the first step only.
    hit(MONDAY + H, 2, 2, { name: "download" }), hit(MONDAY + H + 30, 2, 2),
    // A guide, then a download, from Germany.
    hit(MONDAY + H, 3, 3, { path: "/learn/play-with-friends", country: "DE" }), hit(MONDAY + H + 5, 3, 3, { path: "/learn/play-with-friends", name: "download", country: "DE" }),
    // Home, and a download in another visit: not one visit.
    hit(MONDAY + 2 * H, 4, 4), hit(MONDAY + 4 * H, 4, 5, { name: "download" }),
    // /learn* is every page that starts so.
    hit(MONDAY + H, 5, 6, { path: "/learnings" }),
    // The home page twice, in the same second.
    hit(MONDAY + 5 * H, 6, 9), hit(MONDAY + 5 * H, 6, 9),
    // "/x_*" is pages starting "/x_", not "/x" and any letter.
    hit(MONDAY + 6 * H, 7, 10, { path: "/xyz" }), hit(MONDAY + 6 * H, 8, 11, { path: "/x_y" }),
  )
  await db.prepare(`INSERT INTO funnels (name, steps, created) VALUES ('Home twice', '[{"type":"page","value":"/"},{"type":"page","value":"/"}]', 0),
    ('Underscore', '[{"type":"page","value":"/x_*"},{"type":"event","value":"download"}]', 0)`).run()
  const counts = async (search = "") => {
    const answer = await send("GET", `website/funnels?start=${MONDAY}&end=${MONDAY + 7 * D}&unit=day&tz=${TZ}&${search}`, undefined, { VISITS: db })
    return Object.fromEntries((await answer.json()).funnels.map((f) => [f.name, f.counts]))
  }
  assert.deepEqual(await counts(), {
    "Home page to download": [4, 1],
    "Guides to download": [2, 1],
    "Download page to download": [0, 0],
    // Only visit 9 saw the home page twice: one page view is never two steps.
    "Home twice": [4, 1],
    Underscore: [1, 0],
  })
  assert.deepEqual((await counts("f=country:is:DE"))["Guides to download"], [1, 1])
  assert.deepEqual((await counts("f=country:is:DE"))["Home page to download"], [0, 0])
})

test("came back: each first day's visitors, and who returned 1, 2 … 28 days later", async () => {
  await put(
    // Visitor 1: first on Monday, back on Tuesday and a week later.
    hit(MONDAY + H, 1, 1), hit(MONDAY + D + H, 1, 2), hit(MONDAY + 7 * D + H, 1, 3),
    // Visitor 2: first on Monday, never back.
    hit(MONDAY + 2 * H, 2, 4),
    // Visitor 3: first on Wednesday, back the next day.
    hit(MONDAY + 2 * D, 3, 5), hit(MONDAY + 3 * D + 60, 3, 6),
    // Visitor 4: first seen before the range: not new in it.
    hit(MONDAY - D, 4, 7), hit(MONDAY + H, 4, 8),
  )
  const { after, days } = await retention(db, ask("", { start: MONDAY, end: MONDAY + 7 * D, unit: "day" }), MONDAY + 4 * D)
  assert.deepEqual(after, [1, 2, 3, 4, 5, 6, 7, 14, 21, 28])
  const monday = days.find((d) => d.at === MONDAY)
  const wednesday = days.find((d) => d.at === MONDAY + 2 * D)
  assert.equal(days.length, 2)
  assert.deepEqual([monday.size, monday.back[1], monday.back[2], monday.back[4]], [2, 1, 0, 0])
  // Not yet: today is Friday.
  assert.deepEqual([monday.back[5], monday.back[7]], [null, null])
  assert.deepEqual([wednesday.size, wednesday.back[1], wednesday.back[3]], [1, 1, null])
})

test("Home: goals, right now, and the last 7 days against the 7 before", async () => {
  const at = Math.floor(Date.now() / 1000)
  await put(hit(at - 60, 1, 1), hit(at - 120, 1, 1, { name: "download" }), hit(at - 8 * D, 2, 2))
  const answer = await send("GET", "home", undefined, { VISITS: db, COUNTER: counter() })
  const body = await answer.json()
  assert.equal(answer.status, 200)
  assert.equal(body.goals[0].value, 7)
  assert.deepEqual(body.app.live, { pcs: 2, servers: 1, players: 3, lagging: 0 })
  assert.deepEqual([body.site.here, body.site.now.visitors, body.site.now.downloads], [1, 1, 1])
  assert.deepEqual(body.errors, {})
  const alone = await (await send("GET", "home", undefined, { VISITS: db })).json()
  assert.deepEqual([alone.app, alone.errors.app, alone.site.here], [null, "no-counter", 1])
})
