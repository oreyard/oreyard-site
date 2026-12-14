// The admin panel's alerts: every 5 minutes (the site's cron) each rule's number is measured, its
// "when to send" decided, and its message sent by ntfy to its destinations. Every message, and every
// one held back or failed, goes into `sent`. Rules and their checks: worker/rules.js.
// Before anything is sent: a pause, the rule's snooze and limits, the daily cap, and quiet hours (what
// they hold goes out afterwards, together). Days are India's, like the counter's; schedules and quiet
// hours follow the time zone in Settings (worker/clock.js).

import { DEFAULT_TZ, lastDue, quietUntil, wallClock } from "./clock.js"
import { WATCH, WINDOWS, masked, render } from "./rules.js"
import { SUMMARY, where } from "./website.js"

const INDIA = 19800
const DAY = 86400
/** Hits less than this far apart are one visit (worker/hits.js). */
const ONE_VISIT = 30 * 60
/** Hits are saved a moment after they arrive: "each new one" looks this far behind, so none is missed. */
const LATE = 30
/** "Each new one" never reaches back further than this (a rule that was off, or a check that failed). */
const LOOK_BACK = 3600
const SITE_URL = "https://oreyard.suraniharsh.com"
const ICON = `${SITE_URL}/icon-192.png`
/** Settings for every rule, until they're changed in the panel (migration 0005 starts with the same). */
export const DEFAULT_SETTINGS = { quiet: { from: "23:00", to: "08:00" }, urgent: true, cap: 50, tz: DEFAULT_TZ, paused: null }
/** `sent` and `outside` are kept as long as the hits (13 months). */
const KEEP_FOR = 395 * 86400

const midnight = (at) => Math.floor((at + INDIA) / DAY) * DAY - INDIA
const numberWords = (n) => Number(n).toLocaleString("en-US", { maximumFractionDigits: 1 })

/** The span a window covers at `at`, and the one just before it (null: no "before"). */
export function spanOf(window, at) {
  const today = midnight(at)
  const fixed = WINDOWS[window]?.seconds
  if (fixed) return { from: at - fixed, to: at, before: { from: at - 2 * fixed, to: at - fixed } }
  const lastDays = (n) => ({ from: today + DAY - n * DAY, to: today + DAY, before: { from: today + DAY - 2 * n * DAY, to: today + DAY - n * DAY } })
  if (window === "today") return { from: today, to: at, before: { from: today - DAY, to: at - DAY } }
  if (window === "7d") return lastDays(7)
  if (window === "30d") return lastDays(30)
  if (window === "week") {
    const weekday = new Date((today + INDIA) * 1000).getUTCDay()
    const monday = today - ((weekday + 6) % 7) * DAY
    return { from: monday, to: at, before: { from: monday - 7 * DAY, to: at - 7 * DAY } }
  }
  if (window === "month") {
    const local = new Date((at + INDIA) * 1000)
    const first = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) / 1000 - INDIA
    const before = Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - 1, 1) / 1000 - INDIA
    return { from: first, to: at, before: { from: before, to: before + (at - first) } }
  }
  return { from: at, to: at, before: null }
}

/**
 * Asks each number once per check: the counter for whole days (and by the hour), the site's copy for
 * the rest. Days for the counter are whole: today counts to midnight.
 */
export function reader(env, at) {
  const asked = new Map()
  const once = (key, ask) => {
    if (!asked.has(key)) {
      const promise = ask()
      promise.catch(() => {})
      asked.set(key, promise)
    }
    return asked.get(key)
  }
  const counter = (start, end, unit = "day") =>
    once(`app:${start}:${end}:${unit}`, () => (env.COUNTER ? env.COUNTER.read({ start, end, unit }) : Promise.reject(new Error("no-counter"))))
  const db = env.VISITS

  const site = (metric, filters, match, from, to) =>
    once(`site:${metric}:${JSON.stringify(filters)}:${match}:${from}:${to}`, async () => {
      const range = where({ filters, match }, from, to)
      if (metric.startsWith("site.event.")) {
        const row = await db.prepare(`SELECT COUNT(*) AS n FROM hits WHERE name = ? AND ${range.sql}`).bind(metric.slice(11), ...range.binds).first()
        return row?.n ?? 0
      }
      const row = await db.prepare(SUMMARY.replace("%WHERE%", range.sql)).bind(...range.binds).first()
      if (metric === "site.bounce") return row.visits ? Math.round((row.bounces / row.visits) * 1000) / 10 : null
      if (metric === "site.time") return row.visits ? Math.round((row.time / row.visits / 60) * 10) / 10 : null
      return row[metric.slice(5)] ?? 0
    })

  /** News from outside (worker/hook.js) of one kind, between two times. */
  const outside = (kind, from, to) =>
    once(`hook:${kind}:${from}:${to}`, async () => (await db.prepare("SELECT COUNT(*) AS n FROM outside WHERE kind = ? AND at >= ? AND at < ?").bind(kind, from, to).first())?.n ?? 0)

  /** One number over a window, and over the same time just before. */
  const measure = async ({ metric, window, filters = [], match = "all" }) => {
    if (metric === "app.silent") return { value: await silence(), before: null }
    if (metric.startsWith("hook.")) {
      const span = spanOf(window, at)
      const kind = metric.slice(5)
      const [value, before] = await Promise.all([outside(kind, span.from, span.to), span.before ? outside(kind, span.before.from, span.before.to) : null])
      return { value, before }
    }
    if (metric === "site.silent") {
      const range = where({ filters, match }, 0, at + 1)
      const row = await db.prepare(`SELECT at FROM hits WHERE ${range.sql} ORDER BY at DESC LIMIT 1`).bind(...range.binds).first()
      return { value: row?.at ? Math.round(((at - row.at) / 3600) * 10) / 10 : null, before: null }
    }
    if (metric.startsWith("app.live.")) {
      const today = midnight(at)
      const read = await counter(today, today + DAY)
      return { value: read.live?.[metric.slice(9)] ?? null, before: null }
    }
    const span = spanOf(window, at)
    if (metric.startsWith("app.")) {
      // The counter's days are whole: up to the end of today.
      const days = Math.round((midnight(span.to - 1) + DAY - span.from) / DAY)
      const read = await counter(span.from, span.from + days * DAY)
      const field = metric.slice(4)
      return { value: read.now?.[field] ?? null, before: read.before?.[field] ?? null, places: read.places }
    }
    const [value, before] = await Promise.all([site(metric, filters, match, span.from, span.to), span.before ? site(metric, filters, match, span.before.from, span.before.to) : null])
    return { value, before }
  }

  /** Hours since the last hour a PC reported in; null when no PC was active this week (nothing to miss). */
  const silence = async () => {
    const today = midnight(at)
    const week = await counter(today + DAY - 7 * DAY, today + DAY)
    if (!week.now?.active) return null
    const hour = Math.floor(at / 3600) * 3600
    const hours = await counter(hour - 47 * 3600, hour + 3600, "hour")
    const last = [...(hours.chart ?? [])].reverse().find((point) => point.pcs > 0)
    return last ? Math.max(0, Math.round(((at - (last.at + 3600)) / 3600) * 10) / 10) : 48
  }

  /** The usual value: the same window on each of the `days` days before, on average. */
  const usual = async ({ metric, window, filters = [], match = "all" }, days) => {
    const span = spanOf(window, at)
    const values = await Promise.all(Array.from({ length: days }, (_, i) => site(metric, filters, match, span.from - (i + 1) * DAY, span.to - (i + 1) * DAY)))
    return Math.round((values.reduce((sum, v) => sum + (v ?? 0), 0) / days) * 10) / 10
  }

  /** Where most of a window's visits came from, and from which country: for {top_source}, {top_country}. */
  const tops = async ({ window, filters = [], match = "all" }) => {
    const span = spanOf(window === "now" ? "24h" : window, at)
    const range = where({ filters, match }, span.from, span.to)
    const top = (sql) => db.prepare(`SELECT ${sql} AS value, COUNT(DISTINCT visitor) AS n FROM hits WHERE ${range.sql} GROUP BY 1 ORDER BY n DESC, 1 LIMIT 1`).bind(...range.binds)
    const [source, country] = await db.batch([top("COALESCE(referrer, utm_source, 'typed in or a bookmark')"), top("COALESCE(country, 'somewhere unknown')")])
    return { top_source: source.results[0]?.value ?? "nowhere yet", top_country: country.results[0]?.value ?? "nowhere yet" }
  }

  /**
   * New ones after `since`, up to `upto`: how many, and a few words for each (the country, the page,
   * or the event's details). A new visit is one whose first hit came after `since`; a visit that
   * started before had a hit at most ONE_VISIT before `since`, so that's as far back as it looks.
   */
  const fresh = async ({ metric, filters = [], match = "all" }, since, upto) => {
    if (metric.startsWith("hook.")) {
      const { results } = await db.prepare("SELECT repo, title, branch, url FROM outside WHERE kind = ? AND at > ? AND at <= ? ORDER BY at LIMIT 200").bind(metric.slice(5), since, upto).all()
      return { count: results.length, words: results.map((r) => `${r.repo} ${r.title}${r.branch ? ` (${r.branch})` : ""}`), url: results.at(-1)?.url }
    }
    const range = where({ filters, match }, since + 1, upto + 1)
    if (metric === "site.visits") {
      const rows = await db
        .prepare(
          `SELECT visit, MIN(at) AS first, MAX(country) AS country FROM hits WHERE at >= ? AND at <= ? GROUP BY visit
           HAVING first > ? AND visit IN (SELECT visit FROM hits WHERE ${range.sql}) ORDER BY first LIMIT 200`,
        )
        .bind(since - ONE_VISIT - 60, upto, since, ...range.binds)
        .all()
      return { count: rows.results.length, words: rows.results.map((r) => r.country ?? "?") }
    }
    const condition = metric === "site.views" ? "name IS NULL" : "name = ?"
    const binds = metric === "site.views" ? [] : [metric.slice(11)]
    const rows = await db.prepare(`SELECT country, path, data FROM hits WHERE ${condition} AND ${range.sql} ORDER BY at LIMIT 200`).bind(...binds, ...range.binds).all()
    const words = rows.results.map((r) => {
      const data = r.data ? Object.values(JSON.parse(r.data)).join(" ") : ""
      return [r.country ?? "?", metric === "site.views" ? r.path : data].filter(Boolean).join(" ")
    })
    return { count: rows.results.length, words }
  }

  return { measure, usual, tops, fresh, counter }
}

/** How a metric's number reads in a message. */
export function shown(metric, value) {
  if (value === null || value === undefined) return "–"
  if (metric === "site.bounce") return `${numberWords(value)}%`
  if (metric === "site.time") return `${numberWords(value)} min`
  return numberWords(value)
}

/** The panel's page for what a rule watches, with its range and filters: what tapping opens. */
export function linkFor({ metric, window, filters = [], match = "all" }) {
  const search = new URLSearchParams()
  const preset = { "24h": "24h", today: "today", "7d": "7d", week: "week", "30d": "30d", month: "month" }[window]
  if (preset) search.set("range", preset)
  for (const f of filters) search.append("f", `${f.field}:${f.op}:${f.value}`)
  if (match === "any" && filters.length > 1) search.set("match", "any")
  if (metric.startsWith("hook.")) return `${SITE_URL}/admin/alerts`
  let page = "/admin/app"
  if (metric.startsWith("site.")) {
    page = window === "15m" || window === "1h" || window === "now" ? "/admin/website/realtime" : metric.startsWith("site.event.") ? "/admin/website/events" : "/admin/website"
    if (metric.startsWith("site.event.") && page.endsWith("/events")) search.set("event", metric.slice(11))
  }
  const text = page.endsWith("/realtime") ? "" : search.toString()
  return `${SITE_URL}${page}${text ? `?${text}` : ""}`
}

/** How often a rule is worth measuring: long windows change slowly, and every check reads rows. */
const gapFor = ({ watch, send }) => {
  if (watch.metric.endsWith(".silent")) return 900 - 60
  if (send.when === "each" || send.when === "schedule" || ["now", "15m", "1h"].includes(watch.window)) return 0
  if (["24h", "today"].includes(watch.window)) return 900 - 60
  return 3600 - 60
}

/**
 * One rule, at `at`: what it sees, whether to send now, and what to remember. `test`: always send
 * (the panel's "Send a test now"), and remember nothing.
 */
export async function evaluate(rule, state, at, read, { test = false, tz = DEFAULT_TZ } = {}) {
  const { watch, send } = rule
  const metric = WATCH[watch.metric]
  const next = { ...state, checked: at }
  const fill = { name: rule.name, metric: metric.name, period: WINDOWS[watch.window].name, link: linkFor(watch) }
  let fire = test

  if (send.when === "schedule") {
    const due = lastDue(send, at, tz)
    if (!test && due <= (state.last ?? state.since ?? rule.created)) return { fire: false, state }
    next.last = due
    fire = true
    const lines = await Promise.all(
      send.metrics.map(async (id) => {
        const m = await read.measure({ metric: id, window: WATCH[id].windows.includes(watch.window) ? watch.window : WATCH[id].windows[0] }).catch(() => ({ value: null, before: null }))
        const change = m.before ? ` (${m.value >= m.before ? "+" : ""}${Math.round(((m.value - m.before) / m.before) * 100)}%)` : ""
        return `${WATCH[id].name}: ${shown(id, m.value)}${m.value === null ? "" : change}`
      }),
    )
    Object.assign(fill, { list: lines.join("\n"), value: "", count: send.metrics.length })
    return { fire, fill, state: test ? state : next, numbers: { lines } }
  }

  if (send.when === "each") {
    if (watch.metric.startsWith("app.")) {
      const m = await read.measure({ metric: watch.metric, window: "today" })
      const today = midnight(at)
      const before = state.day === today ? (state.count ?? 0) : 0
      const count = Math.max(0, (m.value ?? 0) - before)
      // Countries of today's new PCs, against the last check's.
      const words = []
      if (watch.metric === "app.new" && m.places) {
        for (const place of m.places) {
          const was = state.day === today ? (state.places?.[place.country] ?? 0) : 0
          for (let i = 0; i < Math.min(10, place.new - was); i++) words.push(place.country)
        }
      }
      Object.assign(next, { day: today, count: m.value ?? 0, places: Object.fromEntries((m.places ?? []).map((p) => [p.country, p.new])) })
      const first = state.day === undefined
      fire = test || (count > 0 && !first)
      Object.assign(fill, { count, value: count, list: words.join(", ") })
      return { fire, fill, state: test ? state : next, numbers: { count, today: m.value } }
    }
    const upto = at - LATE
    const since = test ? upto - 3600 : Math.max(state.since ?? upto, upto - LOOK_BACK)
    const got = await read.fresh(watch, since, upto)
    next.since = upto
    fire = test || got.count > 0
    const shownWords = got.words.slice(0, 10).join(", ") + (got.words.length > 10 ? ` and ${got.words.length - 10} more` : "")
    Object.assign(fill, { count: got.count, value: got.count, list: shownWords, url: got.url })
    return { fire, fill, state: test ? state : next, numbers: { count: got.count } }
  }

  if (!test && at - (state.checked ?? 0) < gapFor(rule)) return { fire: false, state }
  const m = await read.measure(watch)
  const value = m.value
  Object.assign(fill, {
    value: shown(watch.metric, value),
    change: m.before ? `${value >= m.before ? "+" : ""}${Math.round(((value - m.before) / m.before) * 100)}%` : "",
  })
  const numbers = { value, before: m.before ?? null }

  if (send.when === "reaches") {
    fill.target = numberWords(send.target)
    const reached = value === null ? 0 : value >= send.target ? send.target : send.step ? Math.floor(value / send.step) * send.step : 0
    if (reached > (state.sent ?? 0)) {
      fire = true
      next.sent = reached
    } else if (send.again && value !== null && reached < (state.sent ?? 0)) {
      // Fell back: crossing again sends again.
      next.sent = reached
    }
  } else if (send.when === "above" || send.when === "below") {
    fill.threshold = numberWords(send.value)
    const now = value !== null && (send.when === "above" ? value > send.value : value < send.value)
    fire = fire || (now && !state.was)
    next.was = now
  } else if (send.when === "usual") {
    const usual = await read.usual(watch, send.days)
    fill.usual = shown(watch.metric, usual)
    numbers.usual = usual
    const factor = 1 + ((send.direction === "above" ? 1 : -1) * send.percent) / 100
    const now = value !== null && (send.direction === "above" ? value >= send.least && value >= usual * factor && value > usual : value <= usual * factor && usual >= send.least)
    fire = fire || (now && !state.was)
    next.was = now
  }
  return { fire, fill, state: test ? state : next, numbers }
}

/** {top_source} and {top_country}, read only when the message uses them. */
async function withTops(rule, fill, read) {
  const { title, text, click, buttons } = rule.message
  const words = [title, text, click, ...buttons.map((b) => b.url)].join(" ")
  return /\{top_(source|country)\}/.test(words) ? { ...fill, ...(await read.tops(rule.watch)) } : fill
}

/** Sends one message to one destination by ntfy. The token only ever goes to ntfy.sh, whose it is. */
async function post(env, destination, payload) {
  const headers = { "content-type": "application/json" }
  if (env.NTFY_TOKEN && destination.server === "https://ntfy.sh") headers.authorization = `Bearer ${env.NTFY_TOKEN}`
  try {
    const answer = await fetch(`${destination.server}/`, { method: "POST", headers, body: JSON.stringify({ ...payload, topic: destination.topic }) })
    if (answer.ok) return null
    const text = (await answer.text().catch(() => "")).slice(0, 200)
    return `ntfy answered ${answer.status}${text ? `: ${text}` : ""}`
  } catch (error) {
    return `no answer from ntfy: ${String(error?.message ?? error).slice(0, 160)}`
  }
}

/** The message for ntfy: words filled in, within ntfy's sizes, the panel's page on tap. */
/** Text cut to fit ntfy's sizes, in bytes. */
const cut = (text, bytes) => {
  const encoded = new TextEncoder().encode(text)
  return encoded.length <= bytes ? text : `${new TextDecoder().decode(encoded.slice(0, bytes - 3)).replace(/�$/, "")}…`
}

function payloadFor(rule, fill, test) {
  const { message } = rule
  const title = cut(`${test ? "Test: " : ""}${render(message.title, fill)}`, 250)
  const text = cut(render(message.text, fill), 3800)
  return {
    title,
    message: text,
    priority: message.priority,
    tags: message.tags,
    // {url} with no news behind it (a test, a count) falls back to the panel; a button without a link goes.
    click: https(render(message.click || "{link}", fill)) ?? fill.link,
    icon: ICON,
    actions: message.buttons.map((b) => ({ action: "view", label: b.label, url: https(render(b.url, fill)) })).filter((b) => b.url),
  }
}
const https = (url) => (/^https:\/\/[^\s{}]+$/.test(url) ? url : null)

const timeWords = (at, tz) => {
  const c = wallClock(tz, at)
  return `${String(c.hour).padStart(2, "0")}:${String(c.minute).padStart(2, "0")}`
}

/** Why a rule's message can't go now (a pause, its snooze, its limits, the daily cap), or null. */
async function heldBecause(db, rule, settings, at, count) {
  if (settings.paused === true || settings.paused > at) return "everything is paused"
  if (rule.snoozed > at) return `snoozed until ${timeWords(rule.snoozed, settings.tz)}`
  const { hour, day, cooldown } = rule.limits
  if (rule.id && (hour || day || cooldown)) {
    const since = Math.min(at - DAY, at - (cooldown ?? 0) * 3600)
    const row = await db
      .prepare(
        `SELECT COUNT(DISTINCT CASE WHEN at > ?1 THEN at END) AS hour, COUNT(DISTINCT CASE WHEN at > ?2 THEN at END) AS day, MAX(at) AS last
         FROM sent WHERE rule = ?3 AND test = 0 AND status IN ('sent', 'failed', 'queued', 'grouped') AND at > ?4`,
      )
      .bind(at - 3600, at - DAY, rule.id, since)
      .first()
    if (hour && row.hour >= hour) return `at most ${hour} an hour`
    if (day && row.day >= day) return `at most ${day} a day`
    if (cooldown && row.last && at - row.last < cooldown * 3600) return `not again within ${cooldown} h`
  }
  const { n } = await db.prepare("SELECT COUNT(*) AS n FROM sent WHERE at > ? AND status IN ('sent', 'failed', 'queued') AND test = 0").bind(at - DAY).first()
  if (n + count > settings.cap) return `over the daily cap of ${settings.cap}`
  return null
}

/** The quiet hours a rule keeps: its own, the general ones, or none. */
const quietOf = (rule, settings) => (rule.limits.quiet === "never" ? null : rule.limits.quiet === "default" ? settings.quiet : rule.limits.quiet)

/**
 * Sends a rule's message to its destinations (none chosen: all of them) and writes it all down. A test
 * always goes; anything else is first checked against the pause, snooze, limits, cap and quiet hours.
 */
async function deliver(env, rule, fill, numbers, destinations, at, { test = false, settings = DEFAULT_SETTINGS } = {}) {
  const db = env.VISITS
  const payload = payloadFor(rule, fill, test)
  const to = rule.destinations.length ? destinations.filter((d) => rule.destinations.includes(d.id)) : destinations
  const log = (destination, status, error, release = null) =>
    db
      .prepare(
        "INSERT INTO sent (at, rule, rule_name, destination, destination_name, title, text, status, error, numbers, test, payload, release) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .bind(at, rule.id ?? null, rule.name, destination?.id ?? null, destination?.name ?? null, payload.title, payload.message, status, error, JSON.stringify(numbers ?? {}), test ? 1 : 0, JSON.stringify(payload), release)
      .run()
  if (!to.length) {
    const why = destinations.length ? "its destinations were deleted" : "no destination yet"
    await log(null, "held", why)
    return [{ status: "held", error: why }]
  }
  if (!test) {
    const why = await heldBecause(db, rule, settings, at, to.length)
    if (why) {
      await Promise.all(to.map((d) => log(d, "held", why)))
      return to.map((d) => ({ destination: d.name, status: "held", error: why }))
    }
    const release = quietUntil(quietOf(rule, settings), at, settings.tz)
    if (release && !(settings.urgent && payload.priority === 5)) {
      const why = `quiet hours, until ${timeWords(release, settings.tz)}`
      await Promise.all(to.map((d) => log(d, "queued", why, release)))
      return to.map((d) => ({ destination: d.name, status: "queued", error: why }))
    }
  }
  return Promise.all(
    to.map(async (d) => {
      const error = await post(env, d, payload)
      await log(d, error ? "failed" : "sent", error)
      return { destination: d.name, status: error ? "failed" : "sent", error }
    }),
  )
}

/**
 * What quiet hours held, once they're over: for each destination one message, alone as it was or, for
 * several, "3 alerts from quiet hours" with a line each. Nothing goes while everything is paused.
 */
async function release(env, at, destinations, settings) {
  if (settings.paused === true || settings.paused > at) return
  const db = env.VISITS
  const { results } = await db.prepare("SELECT id, destination, rule_name, payload FROM sent WHERE status = 'queued' AND release <= ? ORDER BY id").bind(at).all()
  const byDestination = Map.groupBy(results, (row) => row.destination)
  for (const [id, rows] of byDestination) {
    const destination = destinations.find((d) => d.id === id)
    const ids = rows.map((r) => r.id)
    if (!destination) {
      await db.prepare(`UPDATE sent SET status = 'held', error = 'the destination was deleted' WHERE id IN (${ids.map(() => "?").join(", ")})`).bind(...ids).run()
      continue
    }
    const payloads = rows.map((r) => JSON.parse(r.payload))
    const payload =
      payloads.length === 1
        ? payloads[0]
        : {
            title: `${payloads.length} alerts from quiet hours`,
            message: cut(payloads.map((p) => `• ${p.title}${p.message ? `: ${p.message.split("\n")[0].slice(0, 120)}` : ""}`).join("\n"), 3800),
            priority: Math.max(...payloads.map((p) => p.priority)),
            tags: ["sunrise"],
            click: `${SITE_URL}/admin/alerts`,
            icon: ICON,
            actions: [],
          }
    const name = payloads.length === 1 ? `${rows[0].rule_name} (after quiet hours)` : "After quiet hours"
    const error = await post(env, destination, payload)
    const made = await db
      .prepare(
        "INSERT INTO sent (at, rule, rule_name, destination, destination_name, title, text, status, error, numbers, test, payload) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?) RETURNING id",
      )
      .bind(at, name, destination.id, destination.name, payload.title, payload.message, error ? "failed" : "sent", error, JSON.stringify({ grouped: rows.length }), JSON.stringify(payload))
      .first()
    await db.prepare(`UPDATE sent SET status = 'grouped', error = NULL, via = ? WHERE id IN (${ids.map(() => "?").join(", ")})`).bind(made.id, ...ids).run()
  }
}

const parsed = (row) => ({
  ...row,
  enabled: Boolean(row.enabled),
  watch: JSON.parse(row.watch),
  send: JSON.parse(row.send),
  message: JSON.parse(row.message),
  destinations: JSON.parse(row.destinations),
  state: JSON.parse(row.state),
  limits: { hour: null, day: null, cooldown: null, quiet: "default", ...JSON.parse(row.limits ?? "{}") },
  snoozed: row.snoozed ?? null,
})

/** The settings for every rule, as saved in the panel. */
export async function settingsOf(db) {
  const row = await db.prepare("SELECT value FROM alert_settings WHERE id = 1").first()
  return { ...DEFAULT_SETTINGS, ...(row ? JSON.parse(row.value) : {}) }
}

/**
 * The 5-minute check: every rule that's on; then what quiet hours held, if they're over; then one more
 * try for what failed in the last hour.
 */
export async function check(env, at) {
  const db = env.VISITS
  const [{ results: rules }, { results: destinations }, { results: saved }] = await db.batch([
    db.prepare("SELECT * FROM rules WHERE enabled = 1 ORDER BY id"),
    db.prepare("SELECT * FROM destinations ORDER BY id"),
    db.prepare("SELECT value FROM alert_settings WHERE id = 1"),
  ])
  if (!destinations.length) return
  const settings = { ...DEFAULT_SETTINGS, ...(saved[0] ? JSON.parse(saved[0].value) : {}) }
  const read = reader(env, at)
  for (const row of rules) {
    const rule = parsed(row)
    let result
    try {
      result = await evaluate(rule, rule.state, at, read, { tz: settings.tz })
      delete result.state.error
    } catch (error) {
      result = { fire: false, state: { ...rule.state, checked: at, error: String(error?.message ?? error).slice(0, 200) } }
    }
    if (result.fire) await deliver(env, rule, await withTops(rule, result.fill, read), result.numbers, destinations, at, { settings })
    if (JSON.stringify(result.state) !== row.state) await db.prepare("UPDATE rules SET state = ? WHERE id = ?").bind(JSON.stringify(result.state), rule.id).run()
  }
  await release(env, at, destinations, settings)
  await retry(env, at, destinations)
}

/** Once a day (the 01:40 India check): messages and news older than 13 months go. */
export async function forgetOld(db, at) {
  await db.batch([db.prepare("DELETE FROM sent WHERE at < ?").bind(at - KEEP_FOR), db.prepare("DELETE FROM outside WHERE at < ?").bind(at - KEEP_FOR)])
}

/** Failed sends of the last hour get one more try, at the check after the one that failed. */
async function retry(env, at, destinations) {
  const db = env.VISITS
  const { results } = await db
    .prepare("SELECT id, destination, payload FROM sent WHERE status = 'failed' AND tries = 1 AND at > ? AND at < ? AND test = 0 AND payload IS NOT NULL")
    .bind(at - 3600, at)
    .all()
  for (const row of results) {
    const destination = destinations.find((d) => d.id === row.destination)
    const error = destination ? await post(env, destination, JSON.parse(row.payload)) : "the destination was deleted"
    await db.prepare("UPDATE sent SET tries = 2, status = ?, error = ? WHERE id = ?").bind(error ? "failed" : "sent", error, row.id).run()
  }
}

/** "Send a test now": the rule's message with today's numbers, whatever its "when". */
export async function testRule(env, rule, at) {
  const { results: destinations } = await env.VISITS.prepare("SELECT * FROM destinations ORDER BY id").all()
  const settings = await settingsOf(env.VISITS)
  const read = reader(env, at)
  const result = await evaluate(rule, rule.state ?? {}, at, read, { test: true, tz: settings.tz })
  return deliver(env, rule, await withTops(rule, result.fill, read), result.numbers, destinations, at, { test: true })
}

/** The panel's live preview: what the rule sees now, and the message it would send. */
export async function preview(env, rule, at) {
  const read = reader(env, at)
  const { tz } = await settingsOf(env.VISITS)
  const result = await evaluate(rule, {}, at, read, { test: true, tz })
  const fill = await withTops(rule, result.fill, read)
  const payload = payloadFor(rule, fill, false)
  return { numbers: result.numbers, fill, title: payload.title, text: payload.message, click: payload.click, buttons: payload.actions }
}

/** A test message to one destination, from Settings. */
export async function testDestination(env, destination, at) {
  const payload = { title: "Test from Oreyard Admin", message: `If you can read this, “${destination.name}” works.`, priority: 3, tags: ["white_check_mark"], icon: ICON, click: `${SITE_URL}/admin` }
  const error = await post(env, destination, payload)
  await env.VISITS.prepare("INSERT INTO sent (at, rule, rule_name, destination, destination_name, title, text, status, error, test, payload) VALUES (?, NULL, 'Destination test', ?, ?, ?, ?, ?, ?, 1, ?)")
    .bind(at, destination.id, destination.name, payload.title, payload.message, error ? "failed" : "sent", error, JSON.stringify(payload))
    .run()
  return error
}

export { masked, parsed }
