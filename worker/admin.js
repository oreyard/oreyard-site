// The admin panel's data: /admin/api/*. The pages under /admin are plain files with no numbers in
// them; they ask here. Every answer needs a sign-in that worker/access.js accepts.

import { whoIsIn } from "./access.js"
import { events, hours, overview, readQuestion, realtime, table, visit, visits } from "./website.js"

/** @param {unknown} body @param {number} [status] */
function answer(body, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      // Never kept by a browser or by Cloudflare: each person sees only their own sign-in's answers.
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
      "referrer-policy": "no-referrer",
    },
  })
}

/**
 * @param {Request} request
 * @param {Record<string, any>} env
 */
export async function admin(request, env) {
  const url = new URL(request.url)

  // Anything that changes something must come from the panel itself, never from another site.
  if (request.method !== "GET" && request.method !== "HEAD" && request.headers.get("origin") !== url.origin) {
    return answer({ error: "wrong-origin" }, 403)
  }

  const who = await whoIsIn(request, env)
  if ("error" in who) return answer({ error: who.error }, who.status)

  if (url.pathname === "/admin/api/me" && request.method === "GET") return answer({ email: who.email })
  if (url.pathname === "/admin/api/app" && request.method === "GET") return app(url.searchParams, env)
  if (url.pathname.startsWith(WEBSITE) && request.method === "GET") return website(url.pathname.slice(WEBSITE.length), url.searchParams, env)

  return answer({ error: "not-found" }, 404)
}

const UNITS = ["hour", "day", "month"]

/**
 * The range a page asks for: `start` and `end` in seconds (no `start`: from the very first day),
 * and the chart's `unit`. Anything else is refused.
 * @param {URLSearchParams} search
 * @returns {{ start: number | null, end: number, unit: string } | null}
 */
export function readSpan(search) {
  const seconds = (/** @type {string | null} */ text) => (text !== null && /^\d{1,12}$/.test(text) ? Number(text) : null)
  const start = search.has("start") ? seconds(search.get("start")) : null
  const end = seconds(search.get("end"))
  const unit = search.get("unit") ?? ""
  if (end === null || (search.has("start") && start === null) || (start !== null && end <= start) || !UNITS.includes(unit)) return null
  return { start, end, unit }
}

/**
 * The app's numbers, from the counter Worker (oreyard-website) through the COUNTER binding: a
 * private link with no address on the internet. This Worker keeps no copy.
 * @param {URLSearchParams} search
 * @param {Record<string, any>} env
 */
async function app(search, env) {
  const span = readSpan(search)
  if (!span) return answer({ error: "bad-range" }, 400)
  if (!env.COUNTER) return answer({ error: "no-counter" }, 503)
  try {
    return answer(await env.COUNTER.read(span))
  } catch {
    return answer({ error: "counter-failed" }, 502)
  }
}

const WEBSITE = "/admin/api/website/"
const VISIT = /^[0-9a-f]{32}$/
const EVENT = /^[a-z][a-z-]{0,39}$/

/**
 * The website's numbers, counted from the site's own copy of its visits (worker/website.js).
 * @param {string} part
 * @param {URLSearchParams} search
 * @param {Record<string, any>} env
 */
async function website(part, search, env) {
  if (!env.VISITS) return answer({ error: "no-visits" }, 503)
  const db = env.VISITS
  const at = Math.floor(Date.now() / 1000)
  try {
    if (part === "realtime") return answer(await realtime(db, at))
    if (part === "visit") {
      const id = search.get("id") ?? ""
      return VISIT.test(id) ? answer(await visit(db, id)) : answer({ error: "bad-visit" }, 400)
    }
    if (!["overview", "table", "hours", "events", "visits"].includes(part)) return answer({ error: "not-found" }, 404)
    const question = readQuestion(search, readSpan(search))
    if (!question) return answer({ error: "bad-range" }, 400)
    if (part === "overview") return answer(await overview(db, question, at))
    if (part === "hours") return answer(await hours(db, question))
    if (part === "table") {
      const limit = Number(search.get("limit") ?? "10")
      if (!Number.isInteger(limit) || limit < 1 || limit > 500) return answer({ error: "bad-limit" }, 400)
      const found = await table(db, question, search.get("field") ?? "", limit)
      return found ? answer(found) : answer({ error: "bad-field" }, 400)
    }
    if (part === "events") {
      const name = search.get("name")
      if (name !== null && !EVENT.test(name)) return answer({ error: "bad-event" }, 400)
      return answer(await events(db, question, name, at))
    }
    const after = search.get("after")
    if (after !== null && !/^\d{1,12}:[0-9a-f]{32}$/.test(after)) return answer({ error: "bad-after" }, 400)
    return answer(await visits(db, question, after))
  } catch (error) {
    console.error("The website's numbers failed:", String(error))
    return answer({ error: "visits-failed" }, 502)
  }
}
