// What /admin/api/website/* answers (worker/website.js), the filters a page sends with it, and how
// its values are named on the page. Times are seconds. No imports but the app's helpers.

import { countryName, flag, language, many, number } from "@/lib/admin/app"

export type Field =
  | "path"
  | "referrer"
  | "channel"
  | "utm_source"
  | "utm_medium"
  | "utm_campaign"
  | "country"
  | "region"
  | "city"
  | "browser"
  | "os"
  | "device"
  | "language"
  | "event"
/** What a table can show: the fields, and the first and last page of each visit. */
export type TableField = Field | "entry" | "exit"

export type Op = "is" | "not" | "has" | "hasnt"
/** An empty `value` is "none" (no site, no UTM word…). */
export type Filter = { field: Field; op: Op; value: string }
export type Match = "all" | "any"

/** The filter menu, in groups, with each field's name. */
export const FIELD_GROUPS: { group: string; fields: [Field, string][] }[] = [
  { group: "Pages", fields: [["path", "Page"], ["event", "Event"]] },
  {
    group: "Sources",
    fields: [["referrer", "Site"], ["channel", "Channel"], ["utm_source", "UTM source"], ["utm_medium", "UTM medium"], ["utm_campaign", "UTM campaign"]],
  },
  { group: "Places", fields: [["country", "Country"], ["region", "State"], ["city", "City"]] },
  { group: "Devices", fields: [["browser", "Browser"], ["os", "System"], ["device", "Device"], ["language", "Language"]] },
]
export const FIELD_NAME = Object.fromEntries(FIELD_GROUPS.flatMap((g) => g.fields)) as Record<Field, string>
const isField = (text: string): text is Field => Object.hasOwn(FIELD_NAME, text)

export const OP_NAME: Record<Op, string> = { is: "is", not: "is not", has: "contains", hasnt: "doesn’t contain" }
const isOp = (text: string): text is Op => Object.hasOwn(OP_NAME, text)

/** The filters in a page's address: `f=country:is:IN` (as many as wanted), `match=any`. */
export function readFilters(search: URLSearchParams): { filters: Filter[]; match: Match } {
  const filters: Filter[] = []
  for (const text of search.getAll("f")) {
    const [field, op, ...rest] = text.split(":")
    const value = rest.join(":")
    if (isField(field) && isOp(op) && !((op === "has" || op === "hasnt") && value === "") && filters.length < 10) filters.push({ field, op, value })
  }
  return { filters, match: search.get("match") === "any" ? "any" : "all" }
}

/** Puts filters into an address's search part, replacing any there. */
export function writeFilters(search: URLSearchParams, filters: Filter[], match: Match) {
  search.delete("f")
  search.delete("match")
  for (const f of filters) search.append("f", `${f.field}:${f.op}:${f.value}`)
  if (match === "any" && filters.length > 1) search.set("match", "any")
  return search
}

/** How a value reads: words, maybe a flag, maybe a smaller line after it. */
export type Shown = { text: string; flag?: string; after?: string; none?: boolean }

const DEVICE: Record<string, string> = { computer: "Computer", phone: "Phone", tablet: "Tablet" }

/** A value of a field, as people read it. Null is the field's own "none". */
export function shown(field: TableField, value: string | number | null): Shown {
  if (value === null || value === "") {
    if (field === "referrer") return { text: "Direct", none: true }
    if (field.startsWith("utm_")) return { text: "None", none: true }
    return { text: "Unknown", none: true }
  }
  const text = String(value)
  if (field === "country") return { text: countryName(text), flag: flag(text) }
  if (field === "region" || field === "city") {
    const [country, region, city] = text.split("|")
    if (field === "region") return { text: region || "Unknown", flag: flag(country), after: countryName(country) }
    return { text: city, flag: flag(country), after: region || countryName(country) }
  }
  if (field === "language") return { text: language(text) }
  if (field === "device") return { text: DEVICE[text] ?? text }
  return { text }
}

/** The words for a value, in one line (filter chips, tooltips). */
export const said = (field: TableField, value: string | null) => {
  const s = shown(field, value)
  return [s.flag, s.text, s.after && `(${s.after})`].filter(Boolean).join(" ")
}

export type Summary = { visitors: number; visits: number; views: number; events: number; bounces: number; time: number }
export type Unit = "hour" | "day" | "month"

export type Overview = {
  at: number
  /** The first hit there is, or null: none yet. */
  since: number | null
  range: { from: number; to: number; unit: Unit }
  /** Visitors in the last 30 minutes, with no filters. */
  here: number
  now: Summary
  before: Summary | null
  chart: { at: number; visitors: number; visits: number; views: number }[]
}

export type TableRow = { value: string | null; visitors: number; visits: number; views: number; events: number }
export type Table = { field: TableField; rows: TableRow[]; more: boolean; total: Summary }

export type Hours = { cells: { day: number; hour: number; visitors: number; views: number }[] }

export type Events = {
  range: { from: number; to: number; unit: Unit }
  name: string | null
  chart: { at: number; events: number; visitors: number }[]
  details: { key: string; value: string; events: number; visitors: number }[] | null
}

export type Visit = {
  visit: string
  first: number
  last: number
  views: number
  events: number
  /** The first six letters of the visitor's code (it changes every month). */
  visitor: string
  /** This visitor's how-manieth visit this month. */
  nth: number
  /** Its last hit in the range that matched the filters. */
  seen: number
  entry: string | null
  country: string | null
  region: string | null
  city: string | null
  browser: string
  os: string
  device: string
  language: string | null
  referrer: string | null
  utm_source: string | null
  utm_medium: string | null
  utm_campaign: string | null
}
export type Visits = { visits: Visit[]; next: string | null }
export type Step = { at: number; path: string; name: string | null; data: Record<string, string> | null }

export type Realtime = {
  at: number
  now: Summary
  chart: { at: number; visitors: number; views: number }[]
  feed: (Step & Pick<Visit, "visit" | "visitor" | "referrer" | "utm_source" | "country" | "region" | "city" | "browser" | "os" | "device">)[]
  pages: TableRow[]
  sources: TableRow[]
  countries: TableRow[]
}

/** 45 s, 3 min 12 s, 1 h 05 min. */
export function duration(seconds: number) {
  const s = Math.round(seconds)
  if (s < 60) return `${s} s`
  if (s < 3600) return `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`
  return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")} min`
}

/** A share as a whole percentage; "–" when there's nothing to share. */
export const percent = (part: number, of: number) => (of > 0 ? `${Math.round((part / of) * 100)}%` : "–")

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
const dayAndClock = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })

/** "just now", "4 min ago", "13:05" today, "12 Dec, 13:05" before. */
export function ago(at: number, now: number) {
  const s = now - at
  if (s < 60) return "just now"
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  const date = new Date(at * 1000)
  return new Date(now * 1000).toDateString() === date.toDateString() ? clock.format(date) : dayAndClock.format(date)
}

/** An event's name and details in a few words: "download · windows, 0.1.7". */
export const eventWords = (name: string, data: Record<string, string> | null) =>
  data && Object.keys(data).length ? `${name} · ${Object.values(data).join(", ")}` : name

export { many, number }
