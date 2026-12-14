// POST /m/hook: news from outside (GitHub: a run failed, a release came out), kept in `outside` for the
// alert rules to watch (worker/alerts.js). Only a message signed with the shared secret HOOK_SECRET is
// kept: the sender signs "<time>.<body>" with HMAC-SHA256 and sends
//   x-oreyard-time: <seconds>   x-oreyard-signature: sha256=<hex>
// A message more than 5 minutes old, or one already kept, is turned away.

/** What may come in, and what each needs. */
export const OUTSIDE = {
  "run-failed": { name: "GitHub: a run failed" },
  released: { name: "GitHub: a release came out" },
}
const MOST = 5000
const LATE = 300

const encoder = new TextEncoder()
const fromHex = (hex) => new Uint8Array(hex.match(/../g).map((b) => parseInt(b, 16)))

/** The signature, checked in constant time by the runtime. */
async function signed(secret, time, body, signature) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"])
  return crypto.subtle.verify("HMAC", key, fromHex(signature), encoder.encode(`${time}.${body}`))
}

const text = (value, most) => (typeof value === "string" && value.trim() && value.length <= most ? value.trim() : null)

/** The news, checked: its kind, the repo, a title (workflow or version), the branch, and GitHub's page for it. */
export function readNews(body) {
  if (!body || typeof body !== "object" || !Object.hasOwn(OUTSIDE, body.kind)) return null
  const repo = text(body.repo, 100)
  const title = text(body.title, 200)
  const branch = body.branch === undefined || body.branch === null ? null : text(body.branch, 100)
  const url = text(body.url, 500)
  if (!repo || !/^[\w.-]+(\/[\w.-]+)?$/.test(repo) || !title || (body.branch && !branch)) return null
  if (!url || !/^https:\/\/github\.com\/[^\s]+$/.test(url)) return null
  return { kind: body.kind, repo, title, branch, url }
}

const json = (body, status) => Response.json(body, { status, headers: { "cache-control": "no-store" } })

/** @param {Request} request @param {Record<string, any>} env @param {number} at */
export async function hook(request, env, at) {
  if (!env.HOOK_SECRET || !env.VISITS) return json({ error: "not-set-up" }, 503)
  const time = request.headers.get("x-oreyard-time") ?? ""
  const signature = /^sha256=([0-9a-f]{64})$/.exec(request.headers.get("x-oreyard-signature") ?? "")?.[1]
  const body = await request.text()
  if (body.length > MOST) return json({ error: "too-big" }, 413)
  if (!/^\d{1,12}$/.test(time) || !signature || !(await signed(env.HOOK_SECRET, time, body, signature))) return json({ error: "bad-signature" }, 401)
  if (Math.abs(at - Number(time)) > LATE) return json({ error: "too-old" }, 401)
  let news
  try {
    news = readNews(JSON.parse(body))
  } catch {
    news = null
  }
  if (!news) return json({ error: "bad-news" }, 400)
  const kept = await env.VISITS.prepare("INSERT INTO outside (at, kind, repo, title, branch, url, sig) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (sig) DO NOTHING")
    .bind(at, news.kind, news.repo, news.title, news.branch, news.url, signature)
    .run()
  return json({ kept: kept.meta.changes > 0 }, 202)
}
