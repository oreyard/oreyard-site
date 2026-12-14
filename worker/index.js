// The website's only code on Cloudflare. Everything is a plain file from ./out, except:
// - /m/*: the page-visit counter (Umami Cloud), passed through this site's own address. So a
//   visitor's browser only ever talks to this site, and blockers that stop every "analytics" address
//   don't stop it. The Worker also keeps its own copy of each one, for the admin panel (worker/hits.js).
//   What is counted, and what never is: see ANALYTICS.md.
// - /m/hook: signed news from GitHub for the alerts (worker/hook.js).
// - /admin/api/*: the admin panel's data, for the people Cloudflare Access lets in (worker/admin.js).
// And every 5 minutes, the admin panel's alerts are checked and sent (worker/alerts.js).

import { admin } from "./admin.js"
import { check, forgetOld } from "./alerts.js"
import { NOT_A_PERSON, keepHit, readHit, tidy } from "./hits.js"
import { hook } from "./hook.js"

const SCRIPT = "https://cloud.umami.is/script.js"
const SEND = "https://gateway.umami.is/api/send"

/** Headers the tracker sends that Umami needs back: the visit it belongs to, and the website. */
const PASSED_ON = ["x-umami-cache", "x-umami-website-id"]

/** What the tracker sent, if it is JSON. @param {string} text */
function parse(text) {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/**
 * The visit, with the visitor's internet address added as `payload.ip`.
 *
 * Umami's own servers are behind Cloudflare too, so without it they would see this Worker's address:
 * every visitor would seem to be one person, in the city of the Cloudflare building that served them.
 * Umami reads `payload.ip` for country, state and city and for its visitor number. Anything that isn't
 * a visit as JSON is passed on as it came.
 * @param {any} message @param {string} text @param {string | null} ip
 */
function withVisitorAddress(message, text, ip) {
  if (!ip || !message || typeof message.payload !== "object" || message.payload === null) return text
  return JSON.stringify({ ...message, payload: { ...message.payload, ip } })
}

/** The admin panel is never counted. The page itself doesn't send; this catches it if it ever does. */
function isAdminPage(url) {
  try {
    const { pathname } = new URL(String(url ?? ""), "https://oreyard.invalid")
    return pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/admin.")
  } catch {
    return false
  }
}

/**
 * The footer's "You're visitor #N": adds one to the total and answers the new number. The browser asks
 * once and remembers its number itself; nothing about the visitor is kept here, only the total.
 * Only this site's own pages may ask, and robots get the total without adding to it.
 * @param {Request} request
 * @param {{ VISITS: D1Database }} env
 */
async function countVisitor(request, env) {
  const site = new URL(request.url).origin
  if (request.headers.get("origin") !== site) return new Response("", { status: 403 })
  const robot = NOT_A_PERSON.test(request.headers.get("user-agent") ?? "")
  const row = robot
    ? await env.VISITS.prepare("SELECT total FROM visitors WHERE id = 1").first()
    : await env.VISITS.prepare("UPDATE visitors SET total = total + 1 WHERE id = 1 RETURNING total").first()
  return Response.json({ number: row?.total ?? 0, counted: !robot }, { headers: { "cache-control": "no-store" } })
}

/**
 * Our own copy of a page view or event, saved once the visitor has the answer, so their page never
 * waits for it. At most 60 a minute from one internet address (HITS); the address is used for that
 * and for the visitor code, and never saved.
 * @param {Request} request @param {unknown} message @param {Record<string, any>} env @param {ExecutionContext} ctx
 */
function keep(request, message, env, ctx) {
  const hit = readHit(message, request)
  const ip = request.headers.get("cf-connecting-ip")
  if (!hit || !ip || !env.VISITS) return
  const save = async () => {
    if (env.HITS && !(await env.HITS.limit({ key: ip })).success) return
    await keepHit(env.VISITS, hit, { ip, ua: request.headers.get("user-agent") ?? "", at: Math.floor(Date.now() / 1000) })
  }
  ctx.waitUntil(save().catch((error) => console.error("A hit wasn't saved:", String(error))))
}

const worker = {
  /**
   * @param {Request} request
   * @param {{ ASSETS: { fetch: (r: Request) => Promise<Response> }, VISITS: D1Database } & Record<string, any>} env
   * @param {ExecutionContext} ctx
   */
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url)

    if (pathname === "/m/s.js" && request.method === "GET") {
      // Cloudflare keeps Umami's script for an hour, browsers for an hour too.
      const answer = await fetch(SCRIPT, { cf: { cacheTtl: 3600, cacheEverything: true } })
      if (!answer.ok) return new Response("", { status: 502 })
      return new Response(answer.body, {
        headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": "public, max-age=3600" },
      })
    }

    if (pathname === "/m/api/send" && request.method === "POST") {
      const headers = new Headers({
        "content-type": "application/json",
        // Umami turns these into browser and system, and (with the address below) country, state,
        // city and a visitor number that changes every month; it never stores the address itself.
        "user-agent": request.headers.get("user-agent") ?? "",
      })
      for (const name of PASSED_ON) {
        const value = request.headers.get(name)
        if (value) headers.set(name, value)
      }
      const text = await request.text()
      const message = parse(text)
      if (isAdminPage(message?.payload?.url)) return Response.json({}, { headers: { "cache-control": "no-store" } })
      const answer = await fetch(SEND, { method: "POST", headers, body: withVisitorAddress(message, text, request.headers.get("cf-connecting-ip")) })
      keep(request, message, env, ctx)
      return new Response(answer.body, {
        status: answer.status,
        headers: { "content-type": answer.headers.get("content-type") ?? "application/json", "cache-control": "no-store" },
      })
    }

    if (pathname === "/m/visitor" && request.method === "POST") return countVisitor(request, env)
    if (pathname === "/m/hook" && request.method === "POST") return hook(request, env, Math.floor(Date.now() / 1000))

    if (pathname.startsWith("/admin/api/")) return admin(request, env)

    if (pathname.startsWith("/m/")) return new Response("Not found", { status: 404 })
    return env.ASSETS.fetch(request)
  },

  /**
   * Every 5 minutes (wrangler.jsonc, one cron for both: the account may have only five): the alert
   * rules are checked and their messages sent (worker/alerts.js). At 20:10 UTC, 01:40 in India, hits
   * older than 13 months also become daily totals, and older messages and news are deleted.
   * @param {ScheduledController} event @param {Record<string, any>} env @param {ExecutionContext} ctx
   */
  async scheduled(event, env, ctx) {
    const at = Math.floor(event.scheduledTime / 1000)
    const when = new Date(at * 1000)
    if (when.getUTCHours() === 20 && when.getUTCMinutes() === 10) {
      ctx.waitUntil(tidy(env.VISITS, at).catch((error) => console.error("Tidying failed:", String(error))))
      ctx.waitUntil(forgetOld(env.VISITS, at).catch((error) => console.error("Forgetting old alerts failed:", String(error))))
    }
    ctx.waitUntil(check(env, at).catch((error) => console.error("The alert check failed:", String(error))))
  },
}

export default worker
