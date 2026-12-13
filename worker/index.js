// The website's only code on Cloudflare. Everything is a plain file from ./out, except /m/*: the
// page-visit counter (Umami Cloud), passed through this site's own address. So a visitor's browser
// only ever talks to this site, and blockers that stop every "analytics" address don't stop it.
// What is counted, and what never is: see ANALYTICS.md.

const SCRIPT = "https://cloud.umami.is/script.js"
const SEND = "https://gateway.umami.is/api/send"

/** Headers the tracker sends that Umami needs back: the visit it belongs to, and the website. */
const PASSED_ON = ["x-umami-cache", "x-umami-website-id"]

const worker = {
  /** @param {Request} request @param {{ ASSETS: { fetch: (r: Request) => Promise<Response> } }} env */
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
        // Umami turns these into country, browser and system, and a visitor number that changes
        // every month; it never stores the internet address itself.
        "user-agent": request.headers.get("user-agent") ?? "",
      })
      const ip = request.headers.get("cf-connecting-ip")
      if (ip) headers.set("x-forwarded-for", ip)
      for (const name of PASSED_ON) {
        const value = request.headers.get(name)
        if (value) headers.set(name, value)
      }
      const answer = await fetch(SEND, { method: "POST", headers, body: request.body })
      return new Response(answer.body, {
        status: answer.status,
        headers: { "content-type": answer.headers.get("content-type") ?? "application/json", "cache-control": "no-store" },
      })
    }

    if (pathname.startsWith("/m/")) return new Response("Not found", { status: 404 })
    return env.ASSETS.fetch(request)
  },
}

export default worker
