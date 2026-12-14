// `npm test`. Tokens are signed here with keys made for the test, the way Access signs real ones.

import assert from "node:assert/strict"
import { test } from "node:test"

import { whoIsIn } from "./access.js"

const AUD = "aud-of-the-admin-app"
const NOW = Date.UTC(2026, 11, 14, 12) // 14 Dec 2026, 12:00 UTC
const RSA = { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }

const access = await crypto.subtle.generateKey(RSA, true, ["sign", "verify"])
const stranger = await crypto.subtle.generateKey(RSA, true, ["sign", "verify"])
const published = { ...(await crypto.subtle.exportKey("jwk", access.publicKey)), kid: "k1", alg: "RS256", use: "sig" }

const text = (value) => Buffer.from(typeof value === "string" ? value : JSON.stringify(value)).toString("base64url")

async function token(claims, { key = access.privateKey, header = { alg: "RS256", kid: "k1", typ: "JWT" } } = {}) {
  const body = `${text(header)}.${text(claims)}`
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(body))
  return `${body}.${Buffer.from(signature).toString("base64url")}`
}

/** A team of its own for each test, so the key cache of one never helps another. */
let teams = 0
function setup() {
  const team = `team${++teams}.cloudflareaccess.com`
  const asked = []
  const fetcher = async (url) => {
    asked.push(url)
    return Response.json({ keys: [published] })
  }
  const env = { ACCESS_TEAM: team, ACCESS_AUD: AUD, ADMIN_EMAILS: "owner@example.com, Friend@Example.com" }
  const claims = {
    aud: [AUD],
    iss: `https://${team}`,
    email: "owner@example.com",
    type: "app",
    iat: NOW / 1000 - 60,
    nbf: NOW / 1000 - 60,
    exp: NOW / 1000 + 3600,
  }
  return { team, asked, fetcher, env, claims }
}

const ask = (jwt, host = "oreyard.suraniharsh.com") =>
  new Request(`https://${host}/admin/api/me`, jwt ? { headers: { "cf-access-jwt-assertion": jwt } } : {})

test("a real sign-in from an allowed email gets in", async () => {
  const { fetcher, env, claims, asked, team } = setup()
  assert.deepEqual(await whoIsIn(ask(await token(claims)), env, { fetcher, now: NOW }), { email: "owner@example.com" })
  assert.deepEqual(asked, [`https://${team}/cdn-cgi/access/certs`])
})

test("emails are compared without caring about capitals", async () => {
  const { fetcher, env, claims } = setup()
  const result = await whoIsIn(ask(await token({ ...claims, email: "FRIEND@example.com" })), env, { fetcher, now: NOW })
  assert.deepEqual(result, { email: "friend@example.com" })
})

test("an email Access let in but that isn't on the list stays out", async () => {
  const { fetcher, env, claims } = setup()
  const result = await whoIsIn(ask(await token({ ...claims, email: "someone@gmail.com" })), env, { fetcher, now: NOW })
  assert.deepEqual(result, { status: 403, error: "not-allowed" })
})

test("a service token (no email) stays out", async () => {
  const { fetcher, env, claims } = setup()
  const robot = { ...claims }
  delete robot.email
  const result = await whoIsIn(ask(await token({ ...robot, common_name: "robot.access" })), env, { fetcher, now: NOW })
  assert.deepEqual(result, { status: 403, error: "not-allowed" })
})

test("with a setting missing, nobody gets in", async () => {
  const { fetcher, env, claims } = setup()
  const jwt = await token(claims)
  for (const missing of ["ACCESS_TEAM", "ACCESS_AUD", "ADMIN_EMAILS"]) {
    const result = await whoIsIn(ask(jwt), { ...env, [missing]: "" }, { fetcher, now: NOW })
    assert.deepEqual(result, { status: 503, error: "not-set-up" }, missing)
  }
  assert.deepEqual(await whoIsIn(ask(jwt), { ...env, ADMIN_EMAILS: " , " }, { fetcher, now: NOW }), { status: 503, error: "not-set-up" })
})

test("no token, or garbage, stays out", async () => {
  const { fetcher, env } = setup()
  assert.deepEqual(await whoIsIn(ask(null), env, { fetcher, now: NOW }), { status: 401, error: "no-token" })
  for (const junk of ["abc", "a.b", "a.b.c", "....", `${text("{")}.${text("{}")}.x`]) {
    assert.deepEqual(await whoIsIn(ask(junk), env, { fetcher, now: NOW }), { status: 401, error: "bad-token" }, junk)
  }
})

test("a token signed by someone else's key stays out", async () => {
  const { fetcher, env, claims } = setup()
  const result = await whoIsIn(ask(await token(claims, { key: stranger.privateKey })), env, { fetcher, now: NOW })
  assert.deepEqual(result, { status: 401, error: "bad-token" })
})

test("a changed token stays out", async () => {
  const { fetcher, env, claims } = setup()
  const [header, , signature] = (await token(claims)).split(".")
  const forged = `${header}.${text({ ...claims, email: "friend@example.com" })}.${signature}`
  assert.deepEqual(await whoIsIn(ask(forged), env, { fetcher, now: NOW }), { status: 401, error: "bad-token" })
})

test("unsigned tokens and other kinds of signature stay out", async () => {
  const { fetcher, env, claims } = setup()
  const none = `${text({ alg: "none", kid: "k1" })}.${text(claims)}.`
  assert.deepEqual(await whoIsIn(ask(none), env, { fetcher, now: NOW }), { status: 401, error: "bad-token" })
  const hs = await token(claims, { header: { alg: "HS256", kid: "k1" } })
  assert.deepEqual(await whoIsIn(ask(hs), env, { fetcher, now: NOW }), { status: 401, error: "bad-token" })
  const noKid = await token(claims, { header: { alg: "RS256" } })
  assert.deepEqual(await whoIsIn(ask(noKid), env, { fetcher, now: NOW }), { status: 401, error: "bad-token" })
})

test("a token for another Access app or another team stays out", async () => {
  const { fetcher, env, claims } = setup()
  const otherApp = await token({ ...claims, aud: ["some-other-app"] })
  assert.deepEqual(await whoIsIn(ask(otherApp), env, { fetcher, now: NOW }), { status: 401, error: "wrong-app" })
  const otherTeam = await token({ ...claims, iss: "https://evil.cloudflareaccess.com" })
  assert.deepEqual(await whoIsIn(ask(otherTeam), env, { fetcher, now: NOW }), { status: 401, error: "wrong-team" })
  const audAsText = await token({ ...claims, aud: AUD })
  assert.deepEqual(await whoIsIn(ask(audAsText), env, { fetcher, now: NOW }), { email: "owner@example.com" })
})

test("an old token, or one from the future, stays out", async () => {
  const { fetcher, env, claims } = setup()
  const old = await token({ ...claims, exp: NOW / 1000 - 120 })
  assert.deepEqual(await whoIsIn(ask(old), env, { fetcher, now: NOW }), { status: 401, error: "expired" })
  const early = await token({ ...claims, nbf: NOW / 1000 + 600 })
  assert.deepEqual(await whoIsIn(ask(early), env, { fetcher, now: NOW }), { status: 401, error: "not-yet" })
  const noExp = await token({ ...claims, exp: undefined })
  assert.deepEqual(await whoIsIn(ask(noExp), env, { fetcher, now: NOW }), { status: 401, error: "expired" })
  // A few seconds of clock difference are fine.
  const justNow = await token({ ...claims, exp: NOW / 1000 - 10 })
  assert.deepEqual(await whoIsIn(ask(justNow), env, { fetcher, now: NOW }), { email: "owner@example.com" })
})

test("keys are fetched once an hour, and again for a new key at most once a minute", async () => {
  const { fetcher, env, claims, asked } = setup()
  const jwt = await token(claims)
  await whoIsIn(ask(jwt), env, { fetcher, now: NOW })
  await whoIsIn(ask(jwt), env, { fetcher, now: NOW + 30 * 60 * 1000 })
  assert.equal(asked.length, 1)

  const unknown = await token(claims, { header: { alg: "RS256", kid: "k2" } })
  await whoIsIn(ask(unknown), env, { fetcher, now: NOW + 30 * 60 * 1000 + 1000 })
  assert.equal(asked.length, 2)
  await whoIsIn(ask(unknown), env, { fetcher, now: NOW + 30 * 60 * 1000 + 2000 })
  assert.equal(asked.length, 2, "not again within a minute")

  await whoIsIn(ask(jwt), env, { fetcher, now: NOW + 2 * 60 * 60 * 1000 })
  assert.equal(asked.length, 3, "again after an hour")
})

test("when Access's keys can't be fetched, nobody gets in", async () => {
  const { env, claims } = setup()
  const down = async () => new Response("", { status: 502 })
  assert.deepEqual(await whoIsIn(ask(await token(claims)), env, { fetcher: down, now: NOW }), { status: 503, error: "keys-unreachable" })
  const offline = async () => {
    throw new TypeError("fetch failed")
  }
  assert.deepEqual(await whoIsIn(ask(await token(claims)), env, { fetcher: offline, now: NOW }), { status: 503, error: "keys-unreachable" })
})

test("the stand-in for `wrangler dev` works only on localhost", async () => {
  const { fetcher, env } = setup()
  const dev = { ...env, ADMIN_DEV_EMAIL: "me@localhost" }
  assert.deepEqual(await whoIsIn(ask(null, "localhost:8790"), dev, { fetcher, now: NOW }), { email: "me@localhost" })
  assert.deepEqual(await whoIsIn(ask(null), dev, { fetcher, now: NOW }), { status: 401, error: "no-token" })
})
