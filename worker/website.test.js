// `npm test`. The admin panel's Website numbers (worker/website.js), counted on a real D1 database
// made by Miniflare, with the tables of worker/migrations, and asked through /admin/api/website/*.

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { after, before, beforeEach, test } from "node:test"
import { Miniflare, convertV4MiniflareOptions } from "miniflare"

import { admin } from "./admin.js"
import { events, hours, overview, readQuestion, realtime, table, visit, visits } from "./website.js"

// India: 5 h 30 min ahead of UTC.
const TZ = 330
// Monday 14 Dec 2026, 00:00 in India.
const MONDAY = Date.UTC(2026, 11, 13, 18, 30) / 1000
const H = 3600
const D = 86400

let mf, db
before(async () => {
  mf = new Miniflare(convertV4MiniflareOptions({
    modules: true,
    script: "export default { fetch() { return new Response('') } }",
    compatibilityDate: "2026-12-01",
    d1Databases: ["VISITS"],
  }))
  db = await mf.getD1Database("VISITS")
  for (const file of ["0001_visitors.sql", "0002_hits.sql"]) {
    const sql = readFileSync(new URL(`./migrations/${file}`, import.meta.url), "utf8").replace(/^\s*--.*$/gm, "")
    for (const statement of sql.split(";").map((s) => s.trim()).filter(Boolean)) await db.prepare(statement).run()
  }
})
after(() => mf.dispose())
beforeEach(() => db.prepare("DELETE FROM hits").run())

const hex = (n) => n.toString(16).padStart(32, "0")
/** One hit; `visitor` and `visit` are small numbers here. */
const hit = (at, visitor, visitNo, more = {}) => ({
  at, visitor: hex(visitor), visit: hex(visitNo), path: "/", referrer: null, utm_source: null, utm_medium: null, utm_campaign: null,
  country: "IN", region: "Gujarat", city: "Ahmedabad", browser: "Chrome", os: "Windows", device: "computer", language: "en-IN", name: null, data: null,
  ...more,
})
async function put(...hits) {
  await db.batch(
    hits.map((h) =>
      db.prepare("INSERT INTO hits VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").bind(
        h.at, h.visitor, h.visit, h.path, h.referrer, h.utm_source, h.utm_medium, h.utm_campaign, h.country, h.region, h.city,
        h.browser, h.os, h.device, h.language, h.name, h.data === null ? null : JSON.stringify(h.data),
      ),
    ),
  )
}
/** A question as a page asks it. */
const ask = (search, span = { start: MONDAY, end: MONDAY + 7 * D, unit: "day" }) =>
  readQuestion(new URLSearchParams(`tz=${TZ}&${search}`), span)

test("the headline numbers: visitors, visits, views, one-page visits and time, and the week before", async () => {
  await put(
    // Visitor 1: a visit of three pages over 4 minutes, then a one-page visit the next day.
    hit(MONDAY + 10 * H, 1, 1), hit(MONDAY + 10 * H + 60, 1, 1, { path: "/download" }), hit(MONDAY + 10 * H + 240, 1, 1, { path: "/download", name: "download", data: { system: "windows" } }),
    hit(MONDAY + D + 9 * H, 1, 2),
    // Visitor 2: one page and a scroll event: still one page.
    hit(MONDAY + 2 * D, 2, 3, { path: "/faq" }), hit(MONDAY + 2 * D + 30, 2, 3, { path: "/faq", name: "scroll", data: { depth: "50" } }),
    // The week before.
    hit(MONDAY - 3 * D, 3, 4),
  )
  const answer = await overview(db, ask(""), MONDAY + 3 * D)
  assert.deepEqual(answer.now, { visitors: 2, visits: 3, views: 4, events: 2, bounces: 2, time: 270 })
  assert.deepEqual(answer.before, { visitors: 1, visits: 1, views: 1, events: 0, bounces: 1, time: 0 })
  assert.equal(answer.since, MONDAY - 3 * D)
  // Days in India's time, empty ones too, up to today.
  assert.deepEqual(answer.chart.map((p) => [p.at, p.visitors, p.views]), [
    [MONDAY, 1, 2], [MONDAY + D, 1, 1], [MONDAY + 2 * D, 1, 1], [MONDAY + 3 * D, 0, 0],
  ])
})

test("hours and months, all time, and who's here now", async () => {
  await put(hit(MONDAY + 30, 1, 1), hit(MONDAY + 2 * H + 5, 2, 2), hit(MONDAY - 20 * D, 3, 3), hit(MONDAY + 2 * H + 10, 4, 4))
  const day = await overview(db, ask("", { start: MONDAY, end: MONDAY + D, unit: "hour" }), MONDAY + 2 * H + 600)
  assert.deepEqual(day.chart.map((p) => p.visitors), [1, 0, 2])
  assert.equal(day.here, 2)
  const all = await overview(db, ask("", { start: null, end: MONDAY + 30 * D, unit: "month" }), MONDAY + 3 * H)
  assert.equal(all.before, null)
  // November and December in India.
  assert.deepEqual(all.chart.map((p) => [new Date((p.at + TZ * 60) * 1000).toISOString().slice(0, 10), p.visitors]), [["2026-11-01", 1], ["2026-12-01", 3]])
})

test("filters: is, is not, contains, doesn't contain, none; all of them or any", async () => {
  await put(
    hit(MONDAY + H, 1, 1, { path: "/learn/play-with-friends", referrer: "reddit.com" }),
    hit(MONDAY + H, 2, 2, { path: "/download", country: "US", region: "California", city: "San Jose" }),
    hit(MONDAY + H, 3, 3, { path: "/learn/100%-safe", country: "DE", region: null, city: null, browser: "Firefox" }),
  )
  const visitors = async (search) => (await overview(db, ask(search), MONDAY + 2 * D)).now.visitors
  assert.equal(await visitors("f=country:is:IN"), 1)
  assert.equal(await visitors("f=country:not:IN"), 2)
  assert.equal(await visitors("f=path:has:learn"), 2)
  assert.equal(await visitors("f=path:hasnt:learn"), 1)
  // % and _ are themselves, not wildcards.
  assert.equal(await visitors("f=path:has:100%25"), 1)
  assert.equal(await visitors("f=path:has:_"), 0)
  assert.equal(await visitors("f=referrer:is:"), 2)
  assert.equal(await visitors("f=referrer:not:"), 1)
  assert.equal(await visitors("f=region:is:US|California"), 1)
  assert.equal(await visitors("f=channel:is:Social"), 1)
  assert.equal(await visitors("f=country:is:IN&f=browser:is:Firefox"), 0)
  assert.equal(await visitors("f=country:is:IN&f=browser:is:Firefox&match=any"), 2)
  assert.equal(await visitors(`f=country:is:${encodeURIComponent("IN' OR 1=1 --")}`), 0)
  for (const bad of ["f=ip:is:1", "f=country:like:IN", "f=path:has:", "match=some", "tz=900", "tz=5.5", Array(11).fill("f=country:is:IN").join("&")]) {
    assert.equal(readQuestion(new URLSearchParams(bad), { start: 0, end: 1, unit: "day" }), null, bad)
  }
})

test("tables: values with their numbers, the empty ones too, and where visits came from", async () => {
  const from = [
    ["google.co.in", null, null, "Search"], ["news.google.com", null, null, "Search"], ["gemini.google.com", null, null, "AI"],
    ["chatgpt.com", null, null, "AI"], ["old.reddit.com", null, null, "Social"], [null, "reddit", "post", "Social"],
    [null, "github", "readme", "Referral"], ["example.org", null, null, "Referral"], [null, "newsletter", "email", "Email"],
    [null, null, null, "Direct"], ["googleplex.example", null, null, "Referral"],
  ]
  await put(...from.map(([referrer, utm_source, utm_medium], i) => hit(MONDAY + H, i + 1, i + 1, { referrer, utm_source, utm_medium })))
  const each = new Map((await table(db, ask(""), "channel", 50)).rows.map((r) => [r.value, r.visitors]))
  const expected = new Map()
  for (const [, , , channel] of from) expected.set(channel, (expected.get(channel) ?? 0) + 1)
  assert.deepEqual(Object.fromEntries(each), Object.fromEntries(expected))
  const sites = await table(db, ask(""), "referrer", 3)
  assert.deepEqual(sites.rows[0], { value: null, visitors: 4, visits: 4, views: 4, events: 0 })
  assert.equal(sites.rows.length, 3)
  assert.equal(sites.more, true)
  assert.equal(sites.total.visitors, 11)
})

test("pages count views; entry and exit are each visit's first and last page; places name their country", async () => {
  await put(
    hit(MONDAY + H, 1, 1, { path: "/" }), hit(MONDAY + H + 60, 1, 1, { path: "/download" }), hit(MONDAY + H + 90, 1, 1, { path: "/download", name: "download" }),
    hit(MONDAY + H, 2, 2, { path: "/faq", country: "US", region: "California", city: "San Jose" }), hit(MONDAY + H + 60, 2, 2, { path: "/" , country: "US", region: "California", city: "San Jose" }),
  )
  const rows = async (field) => (await table(db, ask(""), field, 10)).rows.map((r) => [r.value, field === "event" ? r.events : r.views])
  assert.deepEqual(await rows("path"), [["/", 2], ["/download", 1], ["/faq", 1]])
  assert.deepEqual(await rows("entry"), [["/", 1], ["/faq", 1]])
  assert.deepEqual(await rows("exit"), [["/", 1], ["/download", 1]])
  assert.deepEqual(await rows("event"), [["download", 1]])
  assert.deepEqual((await table(db, ask(""), "city", 10)).rows.map((r) => r.value), ["IN|Gujarat|Ahmedabad", "US|California|San Jose"])
  assert.equal(await table(db, ask(""), "ip", 10), null)
})

test("the week's hours, in the browser's time", async () => {
  // Monday 09:00 and 09:30 in India; Sunday 23:00.
  await put(hit(MONDAY + 9 * H, 1, 1), hit(MONDAY + 9.5 * H, 2, 2), hit(MONDAY - H, 3, 3))
  const { cells } = await hours(db, ask("", { start: MONDAY - D, end: MONDAY + D, unit: "hour" }))
  assert.deepEqual(cells.map((c) => [c.day, c.hour, c.visitors]).sort(), [[0, 23, 1], [1, 9, 2]])
})

test("events over time, and the details of one", async () => {
  await put(
    hit(MONDAY + H, 1, 1, { name: "download", data: { system: "windows", button: "hero-download" } }),
    hit(MONDAY + D + H, 2, 2, { name: "download", data: { system: "linux", button: "hero-download" } }),
    hit(MONDAY + D + H, 2, 2, { name: "copy", data: { what: "address" } }),
  )
  const all = await events(db, ask(""), null, MONDAY + 2 * D)
  assert.deepEqual(all.chart.map((p) => p.events), [1, 2, 0])
  assert.equal(all.details, null)
  const one = await events(db, ask(""), "download", MONDAY + 2 * D)
  assert.deepEqual(one.chart.map((p) => p.events), [1, 1, 0])
  assert.deepEqual(one.details.map((d) => [d.key, d.value, d.events]), [["button", "hero-download", 2], ["system", "linux", 1], ["system", "windows", 1]])
})

test("visits, the last seen first, 50 at a time, each with what it did", async () => {
  const many = Array.from({ length: 55 }, (_, i) => hit(MONDAY + i * 60, 1 + (i % 2), i + 1, { referrer: i === 0 ? "reddit.com" : null }))
  await put(...many, hit(MONDAY + 30, 1, 1, { path: "/download" }), hit(MONDAY + 40, 1, 1, { path: "/download", name: "download", data: { system: "linux" } }))
  const first = await visits(db, ask(""), null)
  assert.equal(first.visits.length, 50)
  assert.equal(first.visits[0].visit, hex(55))
  assert.ok(first.next)
  const rest = await visits(db, ask(""), first.next)
  assert.deepEqual(rest.visits.map((v) => v.visit), [hex(5), hex(4), hex(3), hex(2), hex(1)])
  assert.equal(rest.next, null)
  const oldest = rest.visits.at(-1)
  assert.deepEqual([oldest.views, oldest.events, oldest.first, oldest.last, oldest.entry, oldest.referrer, oldest.nth, oldest.visitor.length], [2, 1, MONDAY, MONDAY + 40, "/", "reddit.com", 1, 6])
  // Visitor 1's visits: 1, 3, 5 … so visit 5 is their third.
  assert.equal(rest.visits.find((v) => v.visit === hex(5)).nth, 3)
  const steps = await visit(db, hex(1))
  assert.deepEqual(steps.steps.map((s) => [s.at - MONDAY, s.path, s.name]), [[0, "/", null], [30, "/download", null], [40, "/download", "download"]])
  assert.deepEqual(steps.steps[2].data, { system: "linux" })
  // Filters pick visits; each visit is still shown whole.
  const downloaders = await visits(db, ask("f=event:is:download"), null)
  assert.deepEqual(downloaders.visits.map((v) => [v.visit, v.views]), [[hex(1), 2]])
})

test("realtime: the last 30 minutes only, newest first", async () => {
  const at = MONDAY + 12 * H
  await put(hit(at - 31 * 60, 1, 1), hit(at - 20 * 60, 2, 2, { utm_source: "discord" }), hit(at - 60, 1003, 3, { path: "/download" }), hit(at - 30, 1003, 3, { name: "download", path: "/download", data: { system: "linux" } }))
  const now = await realtime(db, at)
  assert.deepEqual([now.now.visitors, now.now.views, now.now.events], [2, 2, 1])
  assert.equal(now.chart.length, 30)
  assert.deepEqual(now.feed.map((f) => [f.at - at, f.name]), [[-30, "download"], [-60, null], [-1200, null]])
  assert.deepEqual(now.feed[0].data, { system: "linux" })
  assert.deepEqual(now.sources.map((s) => [s.value, s.visitors]), [[null, 1], ["discord", 1]])
  assert.ok(!JSON.stringify(now).includes(hex(1003)), "never the whole visitor code")
  assert.equal(now.feed[0].visitor, hex(1003).slice(0, 6))
})

const signedIn = { ADMIN_DEV_EMAIL: "owner@oreyard.test" }
const get = async (path, env = { ...signedIn, VISITS: db }) => {
  const answer = await admin(new Request(`http://localhost/admin/api/website/${path}`), env)
  return [answer.status, await answer.json()]
}

test("the panel asks through /admin/api/website/*, and anything wrong is refused", async () => {
  await put(hit(Math.floor(Date.now() / 1000) - 60, 1, 1, { name: "download", data: { system: "linux" } }))
  const range = `start=${Math.floor(Date.now() / 1000) - D}&end=${Math.floor(Date.now() / 1000) + H}&unit=hour&tz=${TZ}`
  const [status, body] = await get(`overview?${range}`)
  assert.equal(status, 200)
  assert.equal(body.now.visitors, 1)
  assert.equal((await get(`table?${range}&field=event&limit=5`))[1].rows[0].value, "download")
  assert.equal((await get(`events?${range}&name=download`))[1].details[0].value, "linux")
  assert.equal((await get(`visits?${range}`))[1].visits.length, 1)
  assert.equal((await get(`visit?id=${hex(1)}`))[1].steps.length, 1)
  assert.equal((await get("realtime"))[1].now.visitors, 1)
  assert.equal((await get(`hours?${range}`))[0], 200)
  for (const [path, error] of [
    [`overview?end=1&unit=week`, "bad-range"], [`table?${range}&field=ip`, "bad-field"], [`table?${range}&field=path&limit=900`, "bad-limit"],
    [`events?${range}&name=Robert'); DROP TABLE hits`, "bad-event"], [`visit?id=1`, "bad-visit"], [`visits?${range}&after=x`, "bad-after"],
    [`secrets?${range}`, "not-found"],
  ]) {
    assert.deepEqual((await get(path))[1], { error }, path)
  }
  assert.deepEqual(await get(`overview?${range}`, signedIn), [503, { error: "no-visits" }])
  const out = await admin(new Request(`https://oreyard.suraniharsh.com/admin/api/website/realtime`), { VISITS: db, ACCESS_TEAM: "t.cloudflareaccess.com", ACCESS_AUD: "a", ADMIN_EMAILS: "o@x.test" })
  assert.equal(out.status, 401)
})
