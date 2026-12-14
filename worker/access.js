// Who may open the admin panel (/admin). Cloudflare Access stands in front of it: it asks for a
// one-time code by email and lets in only the emails its policy lists. For each person it lets in,
// it adds a token it has signed (the `Cf-Access-Jwt-Assertion` header). This file checks that token
// again, and that its email is one of ADMIN_EMAILS, so a mistake in Access's settings (a policy that
// lets in too many people, an app on the wrong path) still can't show anyone the panel's data.
//
// Settings: ACCESS_TEAM (the team's address, like `name.cloudflareaccess.com`) and ACCESS_AUD (the
// Access app's "Application Audience (AUD) Tag") are in wrangler.jsonc; ADMIN_EMAILS (comma-separated)
// is a secret, since email addresses are personal. With any of them missing, nobody gets in.

/** Access changes its signing keys now and then; they're fetched again after an hour. */
const KEYS_KEPT_MS = 60 * 60 * 1000
/** A token signed by a key we don't know yet fetches the keys again, at most this often. */
const KEYS_RETRY_MS = 60 * 1000
/** Clocks differ a little between Cloudflare's machines. */
const SKEW_S = 30

/** @type {{ team: string, at: number, byId: Map<string, CryptoKey> }} */
let keys = { team: "", at: 0, byId: new Map() }

/** @param {string} text base64url, as tokens use it */
function bytes(text) {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (text.length % 4)) % 4)
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
}

/** @param {string} part */
const json = (part) => JSON.parse(new TextDecoder().decode(bytes(part)))

/**
 * Access's public key with this id, fetched from the team's address when needed.
 * @param {string} team @param {string} kid @param {typeof fetch} fetcher @param {number} now
 */
async function signingKey(team, kid, fetcher, now) {
  const fresh = keys.team === team && now - keys.at < KEYS_KEPT_MS
  const unknown = !keys.byId.has(kid) && now - keys.at >= KEYS_RETRY_MS
  if (!fresh || (keys.team === team && unknown)) {
    const answer = await fetcher(`https://${team}/cdn-cgi/access/certs`)
    if (!answer.ok) throw new Error(`Access keys: ${answer.status}`)
    const { keys: list } = /** @type {{ keys?: JsonWebKey[] }} */ (await answer.json())
    const byId = new Map()
    for (const jwk of list ?? []) {
      const id = /** @type {{ kid?: string }} */ (jwk).kid
      if (!id || jwk.kty !== "RSA") continue
      const { kty, n, e } = jwk
      byId.set(id, await crypto.subtle.importKey("jwk", { kty, n, e }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]))
    }
    keys = { team, at: now, byId }
  }
  return keys.byId.get(kid)
}

/**
 * The person Access let in, or why nobody is.
 *
 * - 503 `not-set-up`: a setting is missing.
 * - 401: no token, or one that isn't Access's, isn't for this app, or has run out (sign in again).
 * - 403 `not-allowed`: a real sign-in, but the email isn't in ADMIN_EMAILS.
 *
 * @param {Request} request
 * @param {{ ACCESS_TEAM?: string, ACCESS_AUD?: string, ADMIN_EMAILS?: string, ADMIN_DEV_EMAIL?: string }} env
 * @param {{ fetcher?: typeof fetch, now?: number }} [options] for tests
 * @returns {Promise<{ email: string } | { status: number, error: string }>}
 */
export async function whoIsIn(request, env, { fetcher = fetch, now = Date.now() } = {}) {
  // `wrangler dev` on this PC only: .dev.vars (never uploaded) may name who you are there.
  if (env.ADMIN_DEV_EMAIL && new URL(request.url).hostname === "localhost") return { email: env.ADMIN_DEV_EMAIL }

  const team = env.ACCESS_TEAM?.trim()
  const audience = env.ACCESS_AUD?.trim()
  const allowed = (env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
  if (!team || !audience || allowed.length === 0) return { status: 503, error: "not-set-up" }

  const token = request.headers.get("cf-access-jwt-assertion")
  if (!token) return { status: 401, error: "no-token" }
  const parts = token.split(".")
  if (parts.length !== 3) return { status: 401, error: "bad-token" }

  let header, claims
  try {
    header = json(parts[0])
    claims = json(parts[1])
  } catch {
    return { status: 401, error: "bad-token" }
  }
  // Only Access's own kind of signature: never "none", never a key the token brings along.
  if (header?.alg !== "RS256" || typeof header.kid !== "string") return { status: 401, error: "bad-token" }

  let key
  try {
    key = await signingKey(team, header.kid, fetcher, now)
  } catch {
    return { status: 503, error: "keys-unreachable" }
  }
  if (!key) return { status: 401, error: "bad-token" }
  let signed = false
  try {
    signed = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, bytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`))
  } catch {
    signed = false
  }
  if (!signed) return { status: 401, error: "bad-token" }

  const seconds = now / 1000
  const audiences = Array.isArray(claims?.aud) ? claims.aud : [claims?.aud]
  if (claims?.iss !== `https://${team}`) return { status: 401, error: "wrong-team" }
  if (!audiences.includes(audience)) return { status: 401, error: "wrong-app" }
  if (typeof claims.exp !== "number" || claims.exp < seconds - SKEW_S) return { status: 401, error: "expired" }
  if (typeof claims.nbf === "number" && claims.nbf > seconds + SKEW_S) return { status: 401, error: "not-yet" }

  // A service token (a robot) has no email, so it never gets in either.
  const email = typeof claims.email === "string" ? claims.email.trim().toLowerCase() : ""
  if (!email || !allowed.includes(email)) return { status: 403, error: "not-allowed" }
  return { email }
}
