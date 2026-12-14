// The admin panel's data: /admin/api/*. The pages under /admin are plain files with no numbers in
// them; they ask here. Every answer needs a sign-in that worker/access.js accepts.

import { whoIsIn } from "./access.js"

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
