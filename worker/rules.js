// What an alert rule can watch, when it sends, and its message (tables in
// worker/migrations/0004_alerts.sql). Everything the panel sends is checked here before it's kept;
// worker/alerts.js does the watching and the sending.

import { DEFAULT_TZ, isTime, isTimeZone } from "./clock.js"
import { EVENTS } from "./hits.js"
import { OUTSIDE } from "./hook.js"
import { FIELDS } from "./website.js"

/** Over what time a number is counted. `day`: whole days, which the app's numbers need. */
export const WINDOWS = {
  now: { name: "right now" },
  "15m": { name: "in the last 15 minutes", seconds: 900 },
  "1h": { name: "in the last hour", seconds: 3600 },
  "24h": { name: "in the last 24 hours", seconds: 86400 },
  today: { name: "today", day: true },
  "7d": { name: "in the last 7 days", day: true },
  week: { name: "this week", day: true },
  "30d": { name: "in the last 30 days", day: true },
  month: { name: "this month", day: true },
}
const DAYS = ["today", "7d", "week", "30d", "month"]
const SITE = ["15m", "1h", "24h", ...DAYS]

/**
 * What a rule can watch. `windows`: the times it can be counted over. `each`: it counts things one by
 * one, so "each new one" works. `filters`: the website's filters narrow it.
 */
export const WATCH = {
  "app.active": { name: "PCs that opened Oreyard", group: "App", windows: DAYS },
  "app.new": { name: "New PCs", group: "App", windows: DAYS, each: true },
  "app.started": { name: "Worlds started", group: "App", windows: DAYS, each: true },
  "app.joined": { name: "Friends joined", group: "App", windows: DAYS, each: true },
  "app.downloads": { name: "Downloads from GitHub", group: "App", windows: DAYS, each: true },
  "app.live.pcs": { name: "PCs with Oreyard open", group: "App right now", windows: ["now"] },
  "app.live.servers": { name: "Worlds on", group: "App right now", windows: ["now"] },
  "app.live.players": { name: "Players on", group: "App right now", windows: ["now"] },
  "app.live.lagging": { name: "Worlds that lag", group: "App right now", windows: ["now"] },
  "app.silent": { name: "Hours since a PC last reported (while PCs were active this week)", group: "App right now", windows: ["now"] },
  "site.visitors": { name: "Website visitors", group: "Website", windows: SITE, filters: true },
  "site.visits": { name: "Website visits", group: "Website", windows: SITE, filters: true, each: true },
  "site.views": { name: "Website page views", group: "Website", windows: SITE, filters: true, each: true },
  "site.bounce": { name: "Website: left after one page (%)", group: "Website", windows: SITE, filters: true },
  "site.time": { name: "Website: minutes on the site, a visit", group: "Website", windows: SITE, filters: true },
  "site.silent": { name: "Hours since the last website visit (or filtered hit)", group: "Website", windows: ["now"], filters: true },
  ...Object.fromEntries(
    Object.keys(EVENTS).map((name) => [`site.event.${name}`, { name: `Website event “${name}”`, group: "Website events", windows: SITE, filters: true, each: true }]),
  ),
  // News from outside (worker/hook.js).
  ...Object.fromEntries(Object.entries(OUTSIDE).map(([kind, o]) => [`hook.${kind}`, { name: o.name, group: "GitHub", windows: SITE, each: true }])),
}

export const WHEN = ["reaches", "above", "below", "usual", "each", "schedule"]
const OPS = ["is", "not", "has", "hasnt"]
const PRIORITY = [1, 2, 3, 4, 5]

const isText = (value, most, least = 1) => typeof value === "string" && value.trim().length >= least && value.length <= most
const isWhole = (value, least, most) => Number.isInteger(value) && value >= least && value <= most
const isNumber = (value) => typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= 1e12
/** A link a message may open: https, or {link} (the panel's page for it) or {url} (GitHub's page for the news). */
const isLink = (value) => typeof value === "string" && value.length <= 500 && (/^https:\/\/[^\s]+$/.test(value) || value.startsWith("{link}") || value.startsWith("{url}"))

function readFilters(list) {
  if (!Array.isArray(list) || list.length > 10) return null
  const filters = []
  for (const f of list) {
    if (!f || !Object.hasOwn(FIELDS, f.field) || !OPS.includes(f.op) || typeof f.value !== "string" || f.value.length > 300) return null
    if ((f.op === "has" || f.op === "hasnt") && f.value === "") return null
    filters.push({ field: f.field, op: f.op, value: f.value })
  }
  return filters
}

/** What to watch, checked. */
function readWatch(watch, when) {
  if (!watch || typeof watch !== "object" || !Object.hasOwn(WATCH, watch.metric)) return "bad-metric"
  const metric = WATCH[watch.metric]
  // A summary counts all its numbers over one time: whole days suit every one of them.
  const windows = when === "schedule" ? DAYS : metric.windows
  if (!windows.includes(watch.window)) return "bad-window"
  const filters = readFilters(watch.filters ?? [])
  if (!filters || (filters.length && !metric.filters)) return "bad-filters"
  const match = watch.match ?? "all"
  if (match !== "all" && match !== "any") return "bad-filters"
  return { metric: watch.metric, window: watch.window, filters, match }
}

/** When to send, checked against what's watched. */
function readSend(send, watch) {
  if (!send || typeof send !== "object" || !WHEN.includes(send.when)) return "bad-when"
  const metric = WATCH[watch.metric]
  switch (send.when) {
    case "reaches": {
      const step = send.step ?? null
      if (!isWhole(send.target, 1, 1e9) || (step !== null && !isWhole(step, 1, send.target)) || typeof (send.again ?? false) !== "boolean") return "bad-when"
      return { when: "reaches", target: send.target, step, again: send.again ?? false }
    }
    case "above":
    case "below":
      return isNumber(send.value) ? { when: send.when, value: send.value } : "bad-when"
    case "usual": {
      // Against the same time of the days before: for the website's numbers over a day or less.
      if (!watch.metric.startsWith("site.") || watch.metric === "site.silent" || !["15m", "1h", "24h", "today"].includes(watch.window)) return "bad-usual"
      const { direction, percent, least = 0, days = 7 } = send
      if (!["above", "below"].includes(direction) || !isWhole(percent, 1, 10000) || !isNumber(least) || least < 0 || !isWhole(days, 1, 28)) return "bad-usual"
      return { when: "usual", direction, percent, least, days }
    }
    case "each":
      return metric.each ? { when: "each" } : "bad-each"
    case "schedule": {
      const { every, time, weekday = 1, monthday = 1, metrics } = send
      if (!["day", "week", "month"].includes(every) || !isTime(time)) return "bad-schedule"
      if (!isWhole(weekday, 0, 6) || !isWhole(monthday, 1, 28)) return "bad-schedule"
      if (!Array.isArray(metrics) || metrics.length < 1 || metrics.length > 12 || !metrics.every((m) => Object.hasOwn(WATCH, m))) return "bad-schedule"
      return { when: "schedule", every, time, weekday, monthday, metrics: [...new Set(metrics)] }
    }
  }
  return "bad-when"
}

function readMessage(message) {
  if (!message || typeof message !== "object") return "bad-message"
  const { title, text, priority = 3, tags = [], click = "", buttons = [] } = message
  if (!isText(title, 200) || !isText(text, 2000)) return "bad-message"
  if (!PRIORITY.includes(priority)) return "bad-message"
  if (!Array.isArray(tags) || tags.length > 5 || !tags.every((t) => typeof t === "string" && /^[a-z0-9_+-]{1,40}$/.test(t))) return "bad-tags"
  if (click !== "" && !isLink(click)) return "bad-link"
  if (!Array.isArray(buttons) || buttons.length > 3 || !buttons.every((b) => b && isText(b.label, 40) && isLink(b.url))) return "bad-buttons"
  return { title, text, priority, tags, click, buttons: buttons.map((b) => ({ label: b.label.trim(), url: b.url })) }
}

/** Quiet hours: from and to, different times (over midnight is fine). */
const readQuiet = (quiet) => (quiet && isTime(quiet.from) && isTime(quiet.to) && quiet.from !== quiet.to ? { from: quiet.from, to: quiet.to } : null)

/**
 * A rule's own limits: at most so many an hour and a day, not again within `cooldown` hours, and its
 * quiet hours ("default": the ones in Settings; "never": it may send any time; or its own).
 */
export function readLimits(limits = {}) {
  if (!limits || typeof limits !== "object") return "bad-limits"
  const { hour = null, day = null, cooldown = null, quiet = "default" } = limits
  if (!(hour === null || isWhole(hour, 1, 60)) || !(day === null || isWhole(day, 1, 250))) return "bad-limits"
  if (!(cooldown === null || (isNumber(cooldown) && cooldown >= 0.25 && cooldown <= 168))) return "bad-limits"
  const own = typeof quiet === "object" ? readQuiet(quiet) : null
  if (quiet !== "default" && quiet !== "never" && !own) return "bad-quiet"
  return { hour, day, cooldown, quiet: own ?? quiet }
}

/** Settings for every rule: quiet hours (or none), whether urgent breaks through, the daily cap, the time zone. */
export function readSettings(body) {
  if (!body || typeof body !== "object") return "bad-settings"
  const quiet = body.quiet === null ? null : readQuiet(body.quiet)
  if (body.quiet !== null && !quiet) return "bad-quiet"
  if (typeof body.urgent !== "boolean" || !isWhole(body.cap, 1, 250)) return "bad-settings"
  const tz = body.tz ?? DEFAULT_TZ
  if (!isTimeZone(tz)) return "bad-tz"
  return { quiet, urgent: body.urgent, cap: body.cap, tz }
}

/** Until when a snooze or pause lasts: null (not), a time within a year from `at`, or (pause only) true. */
export function readUntil(body, at, forever = false) {
  const until = body?.until
  if (until === null || (forever && until === true)) return { until }
  return isWhole(until, at + 60, at + 366 * 86400) ? { until } : null
}

/** A rule as the panel sends it, checked; or the word for what's wrong. */
export function readRule(body) {
  if (!body || typeof body !== "object") return "bad-rule"
  const name = typeof body.name === "string" ? body.name.trim() : ""
  if (!name || name.length > 80) return "bad-name"
  const when = body.send?.when
  const watch = readWatch(body.watch, when)
  if (typeof watch === "string") return watch
  const send = readSend(body.send, watch)
  if (typeof send === "string") return send
  const message = readMessage(body.message)
  if (typeof message === "string") return message
  const destinations = body.destinations ?? []
  if (!Array.isArray(destinations) || destinations.length > 20 || !destinations.every((d) => isWhole(d, 1, 1e9))) return "bad-destinations"
  const limits = readLimits(body.limits)
  if (typeof limits === "string") return limits
  return { name, enabled: body.enabled !== false, watch, send, message, destinations: [...new Set(destinations)], limits }
}

/** A destination as the panel sends it: a name, an ntfy server, and a topic. */
export function readDestination(body) {
  if (!body || typeof body !== "object") return "bad-destination"
  const name = typeof body.name === "string" ? body.name.trim() : ""
  if (!name || name.length > 60) return "bad-name"
  const server = (typeof body.server === "string" && body.server.trim() ? body.server.trim() : "https://ntfy.sh").replace(/\/+$/, "")
  // https only; plain http is for a test server on this PC.
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(server) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(server)) return "bad-server"
  const topic = typeof body.topic === "string" ? body.topic.trim() : ""
  if (!/^[-_A-Za-z0-9]{1,64}$/.test(topic)) return "bad-topic"
  return { name, server, topic }
}

/** A topic as the panel may show it: enough to tell two apart, never enough to use one. */
export const masked = (topic) => (topic.length <= 6 ? "••••" : `${topic.slice(0, 3)}••••${topic.slice(-2)}`)

/** Fills {value}, {target}… into a message's words; a fill-in it doesn't know stays as it is. */
export const render = (template, fill) => template.replace(/\{([a-z_]+)\}/g, (all, key) => (Object.hasOwn(fill, key) && fill[key] !== null && fill[key] !== undefined ? String(fill[key]) : all))

/** What each kind of rule's messages may use. */
export const FILL_INS = ["name", "value", "metric", "period", "target", "threshold", "change", "usual", "count", "list", "top_source", "top_country", "link", "url"]
