// `npm test`. The panel's data addresses, with the stand-in sign-in that `wrangler dev` uses (it
// works on localhost only; worker/access.test.js checks real sign-ins).

import assert from "node:assert/strict"
import { test } from "node:test"

import { admin, readSpan } from "./admin.js"

const signedIn = { ADMIN_DEV_EMAIL: "owner@oreyard.test" }
const get = (path, env) => admin(new Request(`http://localhost${path}`), env)

test("ranges: seconds, an optional start, and a unit", () => {
  const read = (search) => readSpan(new URLSearchParams(search))
  assert.deepEqual(read("start=100&end=200&unit=day"), { start: 100, end: 200, unit: "day" })
  assert.deepEqual(read("end=200&unit=month"), { start: null, end: 200, unit: "month" })
  for (const bad of ["", "start=100&unit=day", "start=&end=200&unit=day", "start=200&end=200&unit=day", "start=300&end=200&unit=day",
    "start=1e3&end=2000&unit=day", "start=-1&end=200&unit=day", "end=200&unit=week", "end=200", "end=12345678901234&unit=day"]) {
    assert.equal(read(bad), null, bad)
  }
})

test("the app's numbers come from the counter, as it sends them", async () => {
  const asked = []
  const COUNTER = { read: async (span) => (asked.push(span), { now: { active: 3 } }) }
  const answer = await get("/admin/api/app?start=100&end=200&unit=hour", { ...signedIn, COUNTER })
  assert.equal(answer.status, 200)
  assert.deepEqual(await answer.json(), { now: { active: 3 } })
  assert.deepEqual(asked, [{ start: 100, end: 200, unit: "hour" }])
  assert.equal(answer.headers.get("cache-control"), "no-store")
})

test("not without a sign-in, and never a bad range", async () => {
  let called = false
  const COUNTER = { read: async () => ((called = true), {}) }
  const out = await admin(new Request("https://oreyard.suraniharsh.com/admin/api/app?end=200&unit=day"), {
    ACCESS_TEAM: "t.cloudflareaccess.com", ACCESS_AUD: "a", ADMIN_EMAILS: "owner@oreyard.test", COUNTER,
  })
  assert.equal(out.status, 401)
  const bad = await get("/admin/api/app?end=200&unit=week", { ...signedIn, COUNTER })
  assert.equal(bad.status, 400)
  assert.deepEqual(await bad.json(), { error: "bad-range" })
  assert.equal(called, false)
})

test("says so when the counter isn't there or fails", async () => {
  const none = await get("/admin/api/app?end=200&unit=day", signedIn)
  assert.deepEqual([none.status, await none.json()], [503, { error: "no-counter" }])
  const COUNTER = { read: async () => { throw new TypeError("range") } }
  const failed = await get("/admin/api/app?end=200&unit=day", { ...signedIn, COUNTER })
  assert.deepEqual([failed.status, await failed.json()], [502, { error: "counter-failed" }])
})

test("only GET", async () => {
  const COUNTER = { read: async () => ({}) }
  const post = await admin(new Request("http://localhost/admin/api/app?end=200&unit=day", { method: "POST", headers: { origin: "http://localhost" } }), { ...signedIn, COUNTER })
  assert.equal(post.status, 404)
})
