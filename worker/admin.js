// The admin panel's data: /admin/api/*. The pages under /admin are plain files with no numbers in
// them; they ask here. Every answer needs a sign-in that worker/access.js accepts.

import { whoIsIn } from "./access.js"
import * as alerts from "./alert-api.js"
import { readRule, readSettings, readUntil } from "./rules.js"
import { changeFunnel, deleteFunnel, funnels, makeFunnel, readFunnel } from "./funnels.js"
import { changeGoal, deleteGoal, goals, home, makeGoal, metricList, readGoal } from "./goals.js"
import { events, hours, overview, readQuestion, realtime, retention, table, visit, visits } from "./website.js"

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
  if (url.pathname === "/admin/api/home" && request.method === "GET") return env.VISITS ? answer(await home(env, now())) : answer({ error: "no-visits" }, 503)
  const saved = /^\/admin\/api\/(goals|funnels)(?:\/(\d{1,9}))?$/.exec(url.pathname)
  if (saved) return keep(saved[1], saved[2] === undefined ? null : Number(saved[2]), request, env)
  const alert = /^\/admin\/api\/(alerts|sent|rules|destinations)(?:\/(\d{1,9}|preview|test|settings|pause))?(?:\/(test|snooze))?$/.exec(url.pathname)
  if (alert) return alertsApi(alert[1], alert[2] ?? null, alert[3] ?? null, request, url, env)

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

const now = () => Math.floor(Date.now() / 1000)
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
    if (!["overview", "table", "hours", "events", "visits", "funnels", "retention"].includes(part)) return answer({ error: "not-found" }, 404)
    const question = readQuestion(search, readSpan(search))
    if (!question) return answer({ error: "bad-range" }, 400)
    if (part === "overview") return answer(await overview(db, question, at))
    if (part === "funnels") return answer(await funnels(db, question))
    if (part === "retention") return answer(await retention(db, question, at))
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

/** What the panel can make, change and delete: goals and funnels. */
const KINDS = {
  goals: { read: readGoal, make: makeGoal, change: changeGoal, remove: deleteGoal },
  funnels: {
    read: readFunnel,
    make: (env, item, at) => makeFunnel(env.VISITS, item, at),
    change: (env, id, item) => changeFunnel(env.VISITS, id, item),
    remove: (env, id) => deleteFunnel(env.VISITS, id),
  },
}

/**
 * GET /admin/api/goals: every goal with where it stands, and what a goal can count. POST makes one,
 * PUT …/<id> changes it, DELETE …/<id> deletes it; funnels the same (they're listed, with their
 * counts, by /admin/api/website/funnels).
 * @param {"goals" | "funnels"} kind
 * @param {number | null} id
 * @param {Request} request
 * @param {Record<string, any>} env
 */
async function keep(kind, id, request, env) {
  if (!env.VISITS) return answer({ error: "no-visits" }, 503)
  const what = KINDS[kind]
  const method = request.method
  try {
    if (method === "GET" && id === null && kind === "goals") return answer({ metrics: metricList(), goals: await goals(env, now()) })
    if (method === "DELETE" && id !== null) return (await what.remove(env, id)) ? answer({ deleted: id }) : answer({ error: "not-found" }, 404)
    if ((method === "POST" && id === null) || (method === "PUT" && id !== null)) {
      const text = await request.text()
      if (text.length > 10_000) return answer({ error: "too-big" }, 413)
      let body
      try {
        body = JSON.parse(text)
      } catch {
        return answer({ error: "bad-json" }, 400)
      }
      const item = what.read(body)
      if (typeof item === "string") return answer({ error: item }, 400)
      if (method === "PUT") return (await what.change(env, id, item)) ? answer({ id }) : answer({ error: "not-found" }, 404)
      const made = await what.make(env, item, now())
      return made === null ? answer({ error: "too-many" }, 409) : answer({ id: made }, 201)
    }
  } catch (error) {
    console.error(`Saving ${kind} failed:`, String(error))
    return answer({ error: "save-failed" }, 502)
  }
  return answer({ error: "not-found" }, 404)
}

/** A JSON body of at most 20 000 characters, or the answer that refuses it. */
async function bodyOf(request) {
  const text = await request.text()
  if (text.length > 20_000) return { refused: answer({ error: "too-big" }, 413) }
  try {
    return { body: JSON.parse(text) }
  } catch {
    return { refused: answer({ error: "bad-json" }, 400) }
  }
}

/**
 * The alerts (worker/alert-api.js):
 * - GET alerts: rules, destinations (topics masked), the latest history, what a rule can use.
 *   GET sent?before=<id>: older history.
 * - POST rules makes one, PUT/DELETE rules/<id>; POST rules/preview and rules/test take a rule as
 *   the form has it (saved or not) and answer what it would send, or send it now.
 * - POST destinations, PUT/DELETE destinations/<id>, POST destinations/<id>/test.
 * - PUT alerts/settings (quiet hours, urgent, cap, time zone); POST alerts/pause {until: time | true | null};
 *   POST rules/<id>/snooze {until: time | null}.
 * @param {"alerts" | "sent" | "rules" | "destinations"} kind
 * @param {string | null} part an id, "preview" or "test"
 * @param {string | null} test
 * @param {Request} request @param {URL} url @param {Record<string, any>} env
 */
async function alertsApi(kind, part, test, request, url, env) {
  if (!env.VISITS) return answer({ error: "no-visits" }, 503)
  const method = request.method
  const id = part !== null && /^\d+$/.test(part) ? Number(part) : null
  const at = now()
  try {
    if (kind === "alerts" && method === "GET" && part === null) return answer(await alerts.listAlerts(env))
    if (kind === "alerts" && test === null && ((method === "PUT" && part === "settings") || (method === "POST" && part === "pause"))) {
      const { body, refused } = await bodyOf(request)
      if (refused) return refused
      if (part === "pause") {
        const until = readUntil(body, at, true)
        if (!until) return answer({ error: "bad-until" }, 400)
        await alerts.pause(env, until.until)
        return answer({ paused: until.until })
      }
      const settings = readSettings(body)
      if (typeof settings === "string") return answer({ error: settings }, 400)
      await alerts.saveSettings(env, settings)
      return answer({ saved: true })
    }
    if (kind === "sent" && method === "GET" && part === null) {
      const before = url.searchParams.get("before") ?? ""
      return /^\d{1,12}$/.test(before) ? answer(await alerts.history(env, Number(before))) : answer({ error: "bad-before" }, 400)
    }

    if (kind === "rules") {
      if (method === "DELETE" && id !== null && test === null) return (await alerts.deleteRule(env, id)) ? answer({ deleted: id }) : answer({ error: "not-found" }, 404)
      if (method === "POST" && id !== null && test === "snooze") {
        const { body, refused } = await bodyOf(request)
        if (refused) return refused
        const until = readUntil(body, at)
        if (!until) return answer({ error: "bad-until" }, 400)
        return (await alerts.snooze(env, id, until.until)) ? answer({ snoozed: until.until }) : answer({ error: "not-found" }, 404)
      }
      const ok = (method === "POST" && (part === null || part === "preview" || part === "test")) || (method === "PUT" && id !== null)
      if (!ok || test !== null) return answer({ error: "not-found" }, 404)
      const { body, refused } = await bodyOf(request)
      if (refused) return refused
      const rule = readRule(body)
      if (typeof rule === "string") return answer({ error: rule }, 400)
      if (part === "preview") return answer(await alerts.preview(env, alerts.draft(rule, at), at))
      if (part === "test") {
        const sent = await alerts.testRule(env, { ...alerts.draft(rule, at), id: Number.isInteger(body.id) ? body.id : null }, at)
        return answer({ sent })
      }
      if (method === "PUT") return (await alerts.changeRule(env, id, rule, at)) ? answer({ id }) : answer({ error: "not-found" }, 404)
      const made = await alerts.makeRule(env, rule, at)
      return made === null ? answer({ error: "too-many" }, 409) : answer({ id: made }, 201)
    }

    if (kind === "destinations") {
      if (method === "DELETE" && id !== null && test === null) return (await alerts.deleteDestination(env, id)) ? answer({ deleted: id }) : answer({ error: "not-found" }, 404)
      if (method === "POST" && id !== null && test === "test") {
        const kept = await alerts.findDestination(env, id)
        if (!kept) return answer({ error: "not-found" }, 404)
        const error = await alerts.testDestination(env, kept, at)
        return answer({ sent: !error, error })
      }
      if (test !== null || !((method === "POST" && part === null) || (method === "PUT" && id !== null))) return answer({ error: "not-found" }, 404)
      const { body, refused } = await bodyOf(request)
      if (refused) return refused
      const kept = id === null ? null : await alerts.findDestination(env, id)
      if (id !== null && !kept) return answer({ error: "not-found" }, 404)
      const destination = alerts.readDestinationChange(body, kept)
      if (typeof destination === "string") return answer({ error: destination }, 400)
      if (method === "PUT") return (await alerts.changeDestination(env, id, destination)) ? answer({ id }) : answer({ error: "not-found" }, 404)
      const made = await alerts.makeDestination(env, destination, at)
      return made === null ? answer({ error: "too-many" }, 409) : answer({ id: made }, 201)
    }
  } catch (error) {
    console.error(`Alerts (${kind}) failed:`, String(error))
    return answer({ error: "alerts-failed" }, 502)
  }
  return answer({ error: "not-found" }, 404)
}
