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

  return answer({ error: "not-found" }, 404)
}
