// The website's only code on Cloudflare. Everything is a plain file from ./out, except:
// - /m/*: the page-visit counter (Umami Cloud), passed through this site's own address. So a
//   visitor's browser only ever talks to this site, and blockers that stop every "analytics" address
//   don't stop it. What is counted, and what never is: see ANALYTICS.md.
// - /admin/api/*: the admin panel's data, for the people Cloudflare Access lets in (worker/admin.js).

import { admin } from "./admin.js"

const SCRIPT = "https://cloud.umami.is/script.js"
const SEND = "https://gateway.umami.is/api/send"

/** Headers the tracker sends that Umami needs back: the visit it belongs to, and the website. */
const PASSED_ON = ["x-umami-cache", "x-umami-website-id"]

/**
 * The visit, with the visitor's internet address added as `payload.ip`.
 *
 * Umami's own servers are behind Cloudflare too, so without it they would see this Worker's address:
 * every visitor would seem to be one person, in the city of the Cloudflare building that served them.
 * Umami reads `payload.ip` for country, state and city and for its visitor number. Anything that isn't
 * a visit as JSON is passed on as it came. A visit to an admin page gives `null`: it is not sent.
 * @param {Request} request
 */
async function withVisitorAddress(request) {
  const text = await request.text()
  const ip = request.headers.get("cf-connecting-ip")
  try {
    const visit = JSON.parse(text)
    if (!visit || typeof visit.payload !== "object" || visit.payload === null) return text
    if (isAdminPage(visit.payload.url)) return null
    if (!ip) return text
    visit.payload.ip = ip
    return JSON.stringify(visit)
  } catch {
    return text
  }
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

/** Robots, crawlers and test browsers: they open pages too, but aren't visitors. */
const NOT_A_PERSON = /bot|crawl|spider|slurp|headless|lighthouse|preview|fetch|curl|wget|python|node|go-http|java\//i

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

const worker = {
  /** @param {Request} request @param {{ ASSETS: { fetch: (r: Request) => Promise<Response> }, VISITS: D1Database }} env */
  async fetch(request, env) {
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
      const body = await withVisitorAddress(request)
      if (body === null) return Response.json({}, { headers: { "cache-control": "no-store" } })
      const answer = await fetch(SEND, { method: "POST", headers, body })
      return new Response(answer.body, {
        status: answer.status,
        headers: { "content-type": answer.headers.get("content-type") ?? "application/json", "cache-control": "no-store" },
      })
    }

    if (pathname === "/m/visitor" && request.method === "POST") return countVisitor(request, env)

    if (pathname.startsWith("/admin/api/")) return admin(request, env)

    if (pathname.startsWith("/m/")) return new Response("Not found", { status: 404 })
    return env.ASSETS.fetch(request)
  },
}

export default worker
