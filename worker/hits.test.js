// `npm test`. The site's own copy of page views and events (worker/hits.js), on a real D1 database
// made by Miniflare, with the same tables as online (worker/migrations).

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { after, before, beforeEach, test } from "node:test"
import { Miniflare, convertV4MiniflareOptions } from "miniflare"

import { EVENTS, KEEP_FOR, browserOf, deviceOf, forgetSalt, keepHit, readHit, systemOf, tidy } from "./hits.js"
import worker from "./index.js"

const SITE = "https://oreyard.suraniharsh.com"
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"
const IP = "203.0.113.7"
// 14 Dec 2026, noon in India.
const NOON = Date.UTC(2026, 11, 14, 6, 30) / 1000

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
beforeEach(async () => {
  forgetSalt()
  for (const table of ["hits", "salts", "days"]) await db.prepare(`DELETE FROM ${table}`).run()
})

/** A message as Umami's tracker sends it: a page view, or an event with `name`. */
const message = (payload = {}, type = "event") => ({
  type,
  payload: { website: "w", hostname: "oreyard.suraniharsh.com", screen: "1440x900", language: "en-IN", title: "Oreyard", url: "/", referrer: "", ...payload },
})
const request = ({ ua = CHROME, headers = {}, cf = { country: "IN", region: "Gujarat", city: "Ahmedabad" } } = {}) => {
  const r = new Request(`${SITE}/m/api/send`, { method: "POST", headers: { "user-agent": ua, "cf-connecting-ip": IP, ...headers } })
  Object.defineProperty(r, "cf", { value: cf })
  return r
}
const rows = async () => (await db.prepare("SELECT * FROM hits ORDER BY at").all()).results

test("a page view: the page without ?…, UTM words, only the other site's name", () => {
  const hit = readHit(message({ url: "/learn/play-with-friends?utm_source=Reddit&utm_medium=post&ref=abc", referrer: "https://www.reddit.com/r/admincraft/comments/x?y=1" }), request())
  assert.deepEqual(hit, {
    path: "/learn/play-with-friends",
    referrer: "reddit.com",
    utm_source: "reddit",
    utm_medium: "post",
    utm_campaign: null,
    country: "IN",
    region: "Gujarat",
    city: "Ahmedabad",
    browser: "Chrome",
    os: "Windows",
    device: "computer",
    language: "en-IN",
    name: null,
    data: null,
  })
  // From one of this site's pages: the tracker sends just the path.
  assert.equal(readHit(message({ referrer: "/download" }), request()).referrer, null)
  assert.equal(readHit(message({ referrer: `${SITE}/faq` }), request()).referrer, null)
  assert.equal(readHit(message({ referrer: "android-app://com.google" }), request()).referrer, null)
  // An invite link keeps a friend's address after #: never kept.
  assert.equal(readHit(message({ url: "/invite#address=play.example.net&world=Ours" }), request()).path, "/invite")
  assert.equal(readHit(message({ url: "/?utm_source=<script>" }), request()).utm_source, null)
})

test("events: only the listed ones, with only their listed details", () => {
  const hit = readHit(message({ name: "download", data: { system: "windows", version: "0.1.7", button: "hero-download", address: "1.2.3.4" } }), request())
  assert.equal(hit.name, "download")
  assert.deepEqual(JSON.parse(hit.data), { system: "windows", version: "0.1.7", button: "hero-download" })
  assert.equal(readHit(message({ name: "scroll", data: { depth: 75 } }), request()).data, '{"depth":"75"}')
  assert.equal(readHit(message({ name: "demo-done" }), request()).data, null)
  assert.equal(JSON.parse(readHit(message({ name: "faq-open", data: { question: "x".repeat(500) } }), request()).data).question.length, 120)
  assert.equal(readHit(message({ name: "something-new" }), request()), null)
  assert.equal(readHit(message({ name: "toString" }), request()), null)
  assert.equal(readHit(message({ name: 5 }), request()), null)
})

test("nothing from robots, other sites, private browsers, the admin panel, speed or error reports", () => {
  for (const type of ["performance", "error", "identify"]) assert.equal(readHit(message({}, type), request()), null, type)
  assert.equal(readHit(message({ hostname: "evil.example" }), request()), null)
  assert.equal(readHit(message({ url: "https://evil.example/" }), request()), null)
  assert.equal(readHit(message({ url: "/admin/app" }), request()), null)
  assert.equal(readHit(message(), request({ headers: { "sec-gpc": "1" } })), null)
  assert.equal(readHit(message(), request({ headers: { dnt: "1" } })), null)
  for (const ua of ["", "Googlebot/2.1", "Mozilla/5.0 HeadlessChrome/140", "curl/8.0"]) assert.equal(readHit(message(), request({ ua })), null, ua)
  assert.equal(readHit("text", request()), null)
  assert.equal(readHit(null, request()), null)
})

test("browser, system and device from the browser's text", () => {
  assert.deepEqual([browserOf(IPHONE), systemOf(IPHONE), deviceOf(IPHONE)], ["Safari", "iOS", "phone"])
  const tablet = "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"
  assert.deepEqual([browserOf(tablet), systemOf(tablet), deviceOf(tablet)], ["Chrome", "Android", "tablet"])
  const edge = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36 Edg/140.0"
  assert.deepEqual([browserOf(edge), systemOf(edge), deviceOf(edge)], ["Edge", "macOS", "computer"])
  const firefox = "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0"
  assert.deepEqual([browserOf(firefox), systemOf(firefox)], ["Firefox", "Linux"])
})

test("visits and visitors: 30 minutes apart is a new visit; the code never holds the address", async () => {
  const hit = readHit(message(), request())
  await keepHit(db, hit, { ip: IP, ua: CHROME, at: NOON })
  await keepHit(db, { ...hit, path: "/download" }, { ip: IP, ua: CHROME, at: NOON + 29 * 60 })
  await keepHit(db, hit, { ip: IP, ua: CHROME, at: NOON + 60 * 60 })
  await keepHit(db, hit, { ip: IP, ua: IPHONE, at: NOON + 61 * 60 })
  const all = await rows()
  assert.equal(new Set(all.slice(0, 3).map((r) => r.visitor)).size, 1)
  assert.notEqual(all[3].visitor, all[0].visitor)
  assert.equal(all[0].visit, all[1].visit)
  assert.notEqual(all[2].visit, all[1].visit)
  const saved = JSON.stringify(all) + JSON.stringify((await db.prepare("SELECT * FROM salts").all()).results)
  for (const secret of [IP, CHROME, "Chrome/140"]) assert.ok(!saved.includes(secret), secret)
})

test("every page of a visit keeps where the visit came from", async () => {
  const from = readHit(message({ url: "/?utm_source=reddit&utm_medium=post", referrer: "https://www.reddit.com/r/x" }), request())
  await keepHit(db, from, { ip: IP, ua: CHROME, at: NOON })
  await keepHit(db, readHit(message({ url: "/download", referrer: "/" }), request()), { ip: IP, ua: CHROME, at: NOON + 60 })
  // A new visit later starts afresh.
  await keepHit(db, readHit(message({ url: "/faq" }), request()), { ip: IP, ua: CHROME, at: NOON + 3 * 3600 })
  const all = await rows()
  assert.deepEqual(all.map((r) => [r.path, r.referrer, r.utm_source, r.utm_medium]), [
    ["/", "reddit.com", "reddit", "post"],
    ["/download", "reddit.com", "reddit", "post"],
    ["/faq", null, null, null],
  ])
})

test("a new month: a new salt, the old one deleted, so the same visitor gets a new code", async () => {
  const hit = readHit(message(), request())
  await keepHit(db, hit, { ip: IP, ua: CHROME, at: NOON })
  const december = (await db.prepare("SELECT month FROM salts").all()).results
  // 1 January 2027 in India: 18:30 UTC on 31 December.
  forgetSalt()
  await keepHit(db, hit, { ip: IP, ua: CHROME, at: Date.UTC(2026, 11, 31, 19) / 1000 })
  const all = await rows()
  assert.notEqual(all[0].visitor, all[1].visitor)
  assert.deepEqual(december, [{ month: "2026-12" }])
  assert.deepEqual((await db.prepare("SELECT month FROM salts").all()).results, [{ month: "2027-01" }])
})

test("after 13 months only daily totals stay", async () => {
  const old = NOON - KEEP_FOR - 3 * 86400
  const hit = readHit(message(), request())
  await keepHit(db, hit, { ip: IP, ua: CHROME, at: old })
  await keepHit(db, { ...hit, path: "/download" }, { ip: IP, ua: CHROME, at: old + 60 })
  const download = readHit(message({ url: "/download", name: "download", data: { system: "windows", button: "hero-download" } }), request())
  await keepHit(db, download, { ip: IP, ua: CHROME, at: old + 120 })
  await keepHit(db, readHit(message(), request({ ua: IPHONE })), { ip: "198.51.100.1", ua: IPHONE, at: old + 300 })
  await keepHit(db, hit, { ip: IP, ua: CHROME, at: NOON - 86400 })
  await tidy(db, NOON)
  assert.equal((await rows()).length, 1)
  const day = Math.floor((old + 19800) / 86400)
  const total = async (field, value) =>
    db.prepare("SELECT views, visitors, visits, events FROM days WHERE day = ? AND field = ? AND value = ?").bind(day, field, value).first()
  assert.deepEqual(await total("all", ""), { views: 3, visitors: 2, visits: 2, events: 1 })
  assert.deepEqual(await total("path", "/download"), { views: 1, visitors: 1, visits: 1, events: 1 })
  assert.deepEqual(await total("event", "download"), { views: 0, visitors: 1, visits: 1, events: 1 })
  assert.deepEqual(await total("device", "phone"), { views: 1, visitors: 1, visits: 1, events: 0 })
  assert.deepEqual(await total("region", "IN Gujarat"), { views: 3, visitors: 2, visits: 2, events: 1 })
  assert.deepEqual(await total("city", "IN Gujarat Ahmedabad"), { views: 3, visitors: 2, visits: 2, events: 1 })
  assert.deepEqual(await total("detail", "download system=windows"), { views: 0, visitors: 1, visits: 1, events: 1 })
  assert.deepEqual(await total("detail", "download button=hero-download"), { views: 0, visitors: 1, visits: 1, events: 1 })
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM days WHERE field = 'detail'").first()).n, 2)
  // Running again changes nothing.
  await tidy(db, NOON)
  assert.deepEqual(await total("all", ""), { views: 3, visitors: 2, visits: 2, events: 1 })
})

/** The Worker as Cloudflare runs it, with Umami answered here. */
async function send(body, { ua = CHROME, headers = {}, limited = false } = {}) {
  const sent = []
  const waits = []
  const realFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => (sent.push({ url: String(url), body: JSON.parse(init.body) }), new Response("{}"))
  try {
    const r = new Request(`${SITE}/m/api/send`, {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "user-agent": ua, "cf-connecting-ip": IP, "content-type": "application/json", ...headers },
    })
    Object.defineProperty(r, "cf", { value: { country: "IN", region: "Gujarat", city: "Ahmedabad" } })
    const env = { VISITS: db, HITS: { limit: async () => ({ success: !limited }) } }
    const answer = await worker.fetch(r, env, { waitUntil: (p) => waits.push(p) })
    await Promise.all(waits)
    return { status: answer.status, sent }
  } finally {
    globalThis.fetch = realFetch
  }
}

test("the Worker passes each hit to Umami and keeps its copy", async () => {
  const { status, sent } = await send(message({ url: "/download?utm_source=github", referrer: "https://github.com/oreyard/oreyard" }))
  assert.equal(status, 200)
  assert.equal(sent.length, 1)
  assert.equal(sent[0].body.payload.ip, IP)
  const [row] = await rows()
  assert.deepEqual([row.path, row.referrer, row.utm_source, row.country, row.city], ["/download", "github.com", "github", "IN", "Ahmedabad"])
})

test("still to Umami, but no copy: robots, too many at once; neither for the admin panel", async () => {
  assert.equal((await send(message(), { ua: "Googlebot/2.1" })).sent.length, 1)
  assert.equal((await send(message(), { limited: true })).sent.length, 1)
  assert.equal((await send(message({ url: "/admin" }))).sent.length, 0)
  assert.equal((await send(message({}, "performance"))).sent.length, 1)
  assert.equal((await rows()).length, 0)
})

test("ANALYTICS.md lists the same events and details as the code", () => {
  const text = readFileSync(new URL("../ANALYTICS.md", import.meta.url), "utf8")
  const table = text.slice(text.indexOf("| Event |"), text.indexOf("### Button names"))
  const listed = Object.fromEntries(
    table
      .split("\n")
      .filter((line) => /^\| `[a-z-]+` \|/.test(line))
      .map((line) => {
        const [, name, , details] = line.split("|").map((cell) => cell.trim())
        return [name.replaceAll("`", ""), details]
      }),
  )
  assert.deepEqual(Object.keys(listed).sort(), Object.keys(EVENTS).sort())
  for (const [name, keys] of Object.entries(EVENTS)) {
    for (const key of keys) assert.ok(listed[name].includes(`\`${key}\``), `${name}: ${key}`)
  }
  // The funnel form offers the same events.
  const form = readFileSync(new URL("../components/admin/website/funnels.tsx", import.meta.url), "utf8")
  const offered = JSON.parse(/const EVENT_NAMES = (\[[^\]]*\])/.exec(form)[1])
  assert.deepEqual(offered.sort(), Object.keys(EVENTS).sort())
})
