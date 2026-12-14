// The alerts, as the panel sees them (the Worker side: worker/rules.js, worker/alerts.js,
// worker/alert-api.js). Topics come masked; a whole topic is only ever typed or made here.

import type { Filter, Match } from "@/lib/admin/website"

export type WatchMetric = { id: string; name: string; group: string; windows: string[]; each?: boolean; filters?: boolean }
export type When = "reaches" | "above" | "below" | "usual" | "each" | "schedule"

export type Watch = { metric: string; window: string; filters: Filter[]; match: Match }
export type Send =
  | { when: "reaches"; target: number; step: number | null; again: boolean }
  | { when: "above" | "below"; value: number }
  | { when: "usual"; direction: "above" | "below"; percent: number; least: number; days: number }
  | { when: "each" }
  | { when: "schedule"; every: "day" | "week" | "month"; time: string; weekday: number; monthday: number; metrics: string[] }
export type Button = { label: string; url: string }
export type Message = { title: string; text: string; priority: number; tags: string[]; click: string; buttons: Button[] }

export type Quiet = { from: string; to: string }
/** A rule's own limits; `quiet`: the general quiet hours ("default"), none ("never"), or its own. */
export type Limits = { hour: number | null; day: number | null; cooldown: number | null; quiet: "default" | "never" | Quiet }
export type RuleDraft = { name: string; enabled: boolean; watch: Watch; send: Send; message: Message; destinations: number[]; limits: Limits }
export type Rule = RuleDraft & { id: number; created: number; checked: number | null; error: string | null; sent: number | null; snoozed: number | null }
/** For every rule. `paused`: null, true (until resumed) or until a time. */
export type Settings = { quiet: Quiet | null; urgent: boolean; cap: number; tz: string; paused: null | true | number }
export const NO_LIMITS: Limits = { hour: null, day: null, cooldown: null, quiet: "default" }

export type Destination = { id: number; name: string; server: string; topic: string; created: number }
export type Sent = {
  id: number
  at: number
  rule: number | null
  rule_name: string
  destination: number | null
  destination_name: string | null
  title: string
  text: string
  status: "sent" | "failed" | "held" | "queued" | "grouped"
  error: string | null
  numbers: Record<string, unknown> | null
  test: boolean
  tries: number
  release: number | null
  via: number | null
}

export type Alerts = {
  rules: Rule[]
  destinations: Destination[]
  sent: Sent[]
  token: boolean
  settings: Settings
  hook: { set: boolean; last: { at: number; kind: string; repo: string; title: string; branch: string | null; url: string } | null }
  watch: WatchMetric[]
  windows: { id: string; name: string }[]
  when: When[]
  fillIns: string[]
}

export type Preview = {
  numbers: Record<string, unknown>
  title: string
  text: string
  click: string
  buttons: { label: string; url: string }[]
}

/** ntfy's five priorities: each sounds different on the phone. */
export const PRIORITY: { value: number; name: string }[] = [
  { value: 1, name: "Min (no sound)" },
  { value: 2, name: "Low" },
  { value: 3, name: "Default" },
  { value: 4, name: "High" },
  { value: 5, name: "Urgent" },
]

export const WHEN_NAME: Record<When, string> = {
  reaches: "Reaches a number",
  above: "Goes above",
  below: "Goes below",
  usual: "Changes against usual",
  each: "Each new one",
  schedule: "On a schedule",
}

/** Windows "against usual" can compare: a day or less, the website's own numbers. */
export const USUAL_WINDOWS = ["15m", "1h", "24h", "today"]
/** Windows a summary can use: whole days. */
export const DAY_WINDOWS = ["today", "7d", "week", "30d", "month"]
export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

/** The "when"s that make sense for a number. */
export function whenFor(metric: WatchMetric | undefined): When[] {
  if (!metric) return []
  const list: When[] = ["reaches", "above", "below"]
  if (metric.id.startsWith("site.") && metric.id !== "site.silent" && metric.windows.some((w) => USUAL_WINDOWS.includes(w))) list.push("usual")
  if (metric.each) list.push("each")
  list.push("schedule")
  return list
}

/** The windows a rule may count over, for its number and its "when". */
export function windowsFor(metric: WatchMetric | undefined, when: When) {
  if (when === "schedule") return DAY_WINDOWS
  const windows = metric?.windows ?? []
  return when === "usual" ? windows.filter((w) => USUAL_WINDOWS.includes(w)) : windows
}

/** A sensible "when" to start from, once one is picked. */
export function sendFor(when: When, before?: Send): Send {
  switch (when) {
    case "reaches":
      return { when, target: 20, step: null, again: false }
    case "above":
    case "below":
      return { when, value: before && "value" in before ? before.value : 0 }
    case "usual":
      return { when, direction: "above", percent: 200, least: 5, days: 7 }
    case "each":
      return { when }
    case "schedule":
      return { when, every: "day", time: "21:00", weekday: 1, monthday: 1, metrics: ["app.active", "site.visitors"] }
  }
}

/** A good first message for each kind of rule; every one can be changed. */
export function messageFor(when: When): Pick<Message, "title" | "text"> {
  switch (when) {
    case "reaches":
      return { title: "{metric}: {value}", text: "{value} of {target} {period}." }
    case "above":
    case "below":
      return { title: "{metric}: {value}", text: `${when === "above" ? "Above" : "Below"} {threshold} {period}.` }
    case "usual":
      return { title: "{metric}: {value} {period}", text: "Usually {usual} ({change} on the time before). Most came from {top_source}." }
    case "each":
      return { title: "{count} new: {metric}", text: "{list}" }
    case "schedule":
      return { title: "{name}", text: "{list}" }
  }
}

const number = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 })

/** A rule in one line: "Website visitors in the last hour, 200% above usual". */
export function ruleWords(rule: RuleDraft, metrics: Map<string, WatchMetric>, windows: Map<string, string>) {
  const send = rule.send
  if (send.when === "schedule") {
    const at = send.every === "day" ? `Every day at ${send.time}` : send.every === "week" ? `Every ${WEEKDAYS[send.weekday]} at ${send.time}` : `Every month on the ${send.monthday}${nth(send.monthday)} at ${send.time}`
    return `${at}: ${send.metrics.length} ${send.metrics.length === 1 ? "number" : "numbers"} ${windows.get(rule.watch.window) ?? ""}`
  }
  const what = `${metrics.get(rule.watch.metric)?.name ?? rule.watch.metric}${rule.watch.window === "now" ? "" : ` ${windows.get(rule.watch.window) ?? ""}`}`
  const filtered = rule.watch.filters.length ? ` (${rule.watch.filters.length} ${rule.watch.filters.length === 1 ? "filter" : "filters"})` : ""
  switch (send.when) {
    case "reaches":
      return `${what}${filtered} reaches ${number(send.target)}${send.step ? `, every ${number(send.step)} on the way` : ""}`
    case "above":
    case "below":
      return `${what}${filtered} goes ${send.when} ${number(send.value)}`
    case "usual":
      return `${what}${filtered}, ${send.percent}% ${send.direction} usual`
    case "each":
      return `Each new one: ${metrics.get(rule.watch.metric)?.name ?? rule.watch.metric}${filtered}`
  }
}
const nth = (n: number) => (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th")

/** Why the Worker refused a rule or destination, in words. */
export function alertFailure(error: string) {
  const words: Record<string, string> = {
    "bad-name": "Give it a name.",
    "bad-metric": "Pick what to watch.",
    "bad-window": "This number can't be counted over that time.",
    "bad-filters": "Filters only narrow the website's numbers; each needs a value.",
    "bad-when": "Check the numbers under “When to send”.",
    "bad-usual": "“Against usual” works for the website's numbers over a day or less.",
    "bad-each": "“Each new one” needs a number made of separate things, like downloads.",
    "bad-schedule": "A schedule needs a time (like 21:00) and 1 to 12 numbers.",
    "bad-message": "The title (200 letters) and text (2 000) can't be empty or longer.",
    "bad-tags": "Tags are emoji short names, like tada or warning (5 at most).",
    "bad-link": "Links must start with https://, {link} or {url}.",
    "bad-buttons": "Each button needs a name and a link (https://, {link} or {url}); 3 at most.",
    "bad-destinations": "Pick destinations from the list.",
    "bad-limits": "Limits are whole numbers: 1–60 an hour, 1–250 a day; a cool-down of 0.25 to 168 hours.",
    "bad-quiet": "Quiet hours need two different times.",
    "bad-settings": "The daily cap is 1 to 250.",
    "bad-tz": "That time zone isn't known.",
    "bad-until": "Pick a time in the next year.",
    "bad-server": "The server must be an https:// address.",
    "bad-topic": "A topic is 1 to 64 letters, numbers, - and _.",
    "too-many": "There are too many already.",
    "not-found": "It's gone already.",
    "too-big": "That's too long to save.",
    "alerts-failed": "The Worker couldn't do that just now.",
    offline: "No connection to the Worker.",
  }
  return words[error] ?? `The Worker said “${error}”.`
}

/** Sends something to the Worker and answers its JSON, or the error word. */
export async function ask<T>(method: "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<{ data?: T; error?: string }> {
  try {
    const answer = await fetch(path, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const said = await answer.json().catch(() => null)
    if (answer.ok && said) return { data: said as T }
    return { error: typeof said?.error === "string" ? said.error : `http-${answer.status}` }
  } catch {
    return { error: "offline" }
  }
}

/** A topic nobody will guess: anyone who knows a topic on ntfy.sh can read it. */
export function randomTopic() {
  const letters = "abcdefghijkmnpqrstuvwxyz23456789"
  const bytes = crypto.getRandomValues(new Uint8Array(20))
  return `oreyard-${Array.from(bytes, (b) => letters[b % letters.length]).join("")}`
}

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" })
const dayClock = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
/** "until 14:30", or with the day when it isn't today. */
export function untilWords(until: number, now: number) {
  const date = new Date(until * 1000)
  return `until ${new Date(now * 1000).toDateString() === date.toDateString() ? clock.format(date) : dayClock.format(date)}`
}
