// What /admin/api/app answers: the counter Worker's numbers (oreyard-website, worker/app-numbers.js),
// and how they're named on the page. Times are seconds; days start at midnight in India.

export type Counts = Record<string, number>

/** One range's numbers. `active`: each PC once, or null where the counter can't tell. */
export type Summary = {
  active: number | null
  /** PCs a day, on average. */
  daily: number
  new: number
  started: number
  joined: number
  minutes: number
  downloads: number
}

export type Place = { active: number | null; new: number; all: number }
export type Country = Place & { country: string; states: (Place & { state: string })[] }
export type Version = { version: string; windows: number; linux: number; other: number }

export type AppNumbers = {
  at: number
  /** The first day there are numbers for. */
  since: number | null
  range: { from: number; to: number; days: number; unit: "hour" | "day" | "month" }
  live: { pcs: number; servers: number; players: number; lagging: number }
  /** Where the PCs open right now are, by country. Missing from a counter older than the map. */
  liveIn?: { country: string; pcs: number }[]
  /** The most at once today. */
  most: Counts
  now: Summary
  /** The same number of days just before; none for "all time". */
  before: Summary | null
  /** Hours: PCs open that hour. Days: PCs that day. Months: PCs a day on average. */
  chart: { at: number; pcs: number; new: number }[]
  places: Country[]
  events: Counts
  downloads: {
    all: number
    range: number
    windows: number
    linux: number
    core: number
    since: number | null
    versions: Version[]
    days: { at: number; n: number }[]
  }
  totals: Record<string, Counts | undefined>
  steps: Counts
  stayed: { days: number; n: number; of: number }[]
  usual: { at: number; n: number }[]
}

export const number = (n: number) => n.toLocaleString("en", { maximumFractionDigits: 1 })
export const many = (n: number, one: string, more = one + "s") => `${number(n)} ${n === 1 ? one : more}`

const countries = new Intl.DisplayNames("en", { type: "region" })
const languages = new Intl.DisplayNames("en", { type: "language" })
const said = (names: Intl.DisplayNames, code: string) => {
  try {
    return names.of(code) ?? code
  } catch {
    return code
  }
}

/** Cloudflare's two letters; "?" or "XX" when it didn't know. */
export const isCountry = (code: string) => /^[A-Z]{2}$/.test(code) && code !== "XX"
export const countryName = (code: string) => (isCountry(code) ? said(countries, code) : "Unknown")
export const flag = (code: string) => (isCountry(code) ? String.fromCodePoint(...[...code].map((letter) => 127397 + letter.charCodeAt(0))) : "")
export const language = (code: string) => (code === "Others" ? code : said(languages, code))
export const known = (name: string) => (name === "?" ? "Unknown" : name)

export type Row = { name: string; n: number }

/** In this order, with these names. */
export const named = (counts: Counts = {}, names: [key: string, name: string][]): Row[] =>
  names.map(([key, name]) => ({ name, n: counts[key] ?? 0 }))

/** The biggest first; the smallest together. */
export function biggest(counts: Counts = {}, top = 6, name = (key: string) => key): Row[] {
  const rows = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([key, n]) => ({ name: name(key), n }))
  if (rows.length <= top) return rows
  return [...rows.slice(0, top - 1), { name: "Others", n: rows.slice(top - 1).reduce((all, row) => all + row.n, 0) }]
}

/** The newest version first; the oldest together. */
export function byVersion(counts: Counts = {}): Row[] {
  const rows = Object.entries(counts)
    .sort((a, b) => b[0].localeCompare(a[0], "en", { numeric: true }))
    .map(([name, n]) => ({ name, n }))
  if (rows.length <= 6) return rows
  return [...rows.slice(0, 6), { name: "Older", n: rows.slice(6).reduce((all, row) => all + row.n, 0) }]
}

/** How much bigger or smaller than before, or null when there's nothing to compare with. */
export function change(now: number | null, before: number | null | undefined): number | null {
  if (now === null || before === null || before === undefined || before === 0) return null
  return (now - before) / before
}

export const ON_OFF: [string, string][] = [["on", "On"], ["off", "Off"]]
