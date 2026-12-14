// The admin panel's date ranges, like Umami's: a choice from the menu (or a custom range) plus how many
// periods back the ← → buttons have stepped. All of it lives in the page's address (?range=7d&step=-1,
// or ?from=2026-12-01&to=2026-12-14), so a link or a notification can open the panel on any range.
// Times are the browser's own (local) time. No imports: `npm test` runs this file as it is.

export type Preset = "today" | "24h" | "week" | "7d" | "month" | "30d" | "90d" | "year" | "6m" | "12m" | "all"

/** `step`: 0 is the period that includes now, -1 the one before it, and so on. Never above 0. */
export type Range = { preset: Preset; step: number } | { from: string; to: string; step: number }

/** `start` is null for "all time" (from the first number there is); `end` is not included. */
export type Span = { start: Date | null; end: Date; unit: "hour" | "day" | "month" }

export const LABEL: Record<Preset, string> = {
  today: "Today",
  "24h": "Last 24 hours",
  week: "This week",
  "7d": "Last 7 days",
  month: "This month",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  year: "This year",
  "6m": "Last 6 months",
  "12m": "Last 12 months",
  all: "All time",
}

/** The menu, top to bottom; "-" is a line between groups. "Custom range" comes after it. */
export const MENU: (Preset | "-")[] = ["today", "24h", "-", "week", "7d", "-", "month", "30d", "90d", "-", "year", "6m", "12m", "-", "all"]

/** What the panel opens on: the goal is about the last 7 days. */
const OPENS_ON: Preset = "7d"
export const DEFAULT: Range = { preset: OPENS_ON, step: 0 }

const isPreset = (value: string | null): value is Preset => value !== null && Object.hasOwn(LABEL, value)

const dayOf = (d: Date, plus = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + plus)
const monthOf = (d: Date, plus = 0) => new Date(d.getFullYear(), d.getMonth() + plus, 1)
const pad = (n: number) => String(n).padStart(2, "0")

/** 2026-12-14, in local time. */
export function dayText(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** A real day written as 2026-12-14, or null. */
export function readDay(text: string | null): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text ?? "")
  if (!match) return null
  const [year, month, day] = match.slice(1).map(Number)
  const d = new Date(year, month - 1, day)
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day ? d : null
}

/** Whole days from `a` to `b` (both at midnight), safe across clock changes. */
const daysBetween = (a: Date, b: Date) => Math.round((dayOf(b).getTime() - dayOf(a).getTime()) / 86_400_000)

/** The range a page address asks for; anything it doesn't understand gives the default. */
export function readRange(search: URLSearchParams): Range {
  const step = Math.min(0, Math.max(-1000, Math.trunc(Number(search.get("step")) || 0)))
  const from = readDay(search.get("from"))
  const to = readDay(search.get("to"))
  if (from && to && from <= to) return { from: dayText(from), to: dayText(to), step }
  // No `range=` means the default one (rangeSearch leaves it out), still with its step.
  const asked = search.get("range")
  const preset = isPreset(asked) ? asked : OPENS_ON
  return { preset, step: preset === "all" ? 0 : step }
}

/** The address part for a range, without what is already the default. */
export function rangeSearch(range: Range): string {
  const search = new URLSearchParams()
  if ("from" in range) {
    search.set("from", range.from)
    search.set("to", range.to)
  } else if (range.preset !== OPENS_ON) {
    search.set("range", range.preset)
  }
  if (range.step < 0) search.set("step", String(range.step))
  return search.toString()
}

/** Whether ← can step back (all time can't). */
/** For numbers kept in whole days (the app's): "Last 24 hours" becomes today. */
export const inWholeDays = (range: Range): Range => ("preset" in range && range.preset === "24h" ? { preset: "today", step: range.step } : range)
export const MENU_DAYS = MENU.filter((item) => item !== "24h")

export const canStep = (range: Range) => "from" in range || range.preset !== "all"

/** The span of time a range covers, at `now`. */
export function spanOf(range: Range, now: Date): Span {
  const k = range.step
  if ("from" in range) {
    const from = readDay(range.from) ?? dayOf(now)
    const to = readDay(range.to) ?? dayOf(now)
    const length = daysBetween(from, to) + 1
    return {
      start: dayOf(from, k * length),
      end: dayOf(to, 1 + k * length),
      unit: length <= 2 ? "hour" : length <= 92 ? "day" : "month",
    }
  }
  const lastDays = (n: number): Span => ({ start: dayOf(now, 1 - n + n * k), end: dayOf(now, 1 + n * k), unit: "day" })
  const lastMonths = (n: number): Span => ({ start: monthOf(now, 1 - n + n * k), end: monthOf(now, 1 + n * k), unit: "month" })
  switch (range.preset) {
    case "today":
      return { start: dayOf(now, k), end: dayOf(now, k + 1), unit: "hour" }
    case "24h": {
      // Whole hours, so the chart's bars line up: up to the end of the hour that's going on now.
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1 + 24 * k)
      return { start: new Date(end.getFullYear(), end.getMonth(), end.getDate(), end.getHours() - 24), end, unit: "hour" }
    }
    case "week": {
      // Weeks start on Monday.
      const monday = dayOf(now, -((now.getDay() + 6) % 7) + 7 * k)
      return { start: monday, end: dayOf(monday, 7), unit: "day" }
    }
    case "7d":
      return lastDays(7)
    case "30d":
      return lastDays(30)
    case "90d":
      return lastDays(90)
    case "month":
      return { start: monthOf(now, k), end: monthOf(now, k + 1), unit: "day" }
    case "year":
      return { start: new Date(now.getFullYear() + k, 0, 1), end: new Date(now.getFullYear() + k + 1, 0, 1), unit: "month" }
    case "6m":
      return lastMonths(6)
    case "12m":
      return lastMonths(12)
    case "all":
      return { start: null, end: dayOf(now, 1), unit: "month" }
  }
}

const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", options)
const dayMonth = format({ day: "numeric", month: "short" })
const dayMonthYear = format({ day: "numeric", month: "short", year: "numeric" })
const monthYear = format({ month: "long", year: "numeric" })
const shortMonthYear = format({ month: "short", year: "numeric" })
const shortMonth = format({ month: "short" })
const weekdayDayMonth = format({ weekday: "short", day: "numeric", month: "short" })
const dayMonthHour = format({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })

/** 8 – 14 Dec 2026, 28 Nov – 4 Dec 2026, or 28 Dec 2025 – 3 Jan 2026 (both days included). */
function days(first: Date, last: Date) {
  if (dayText(first) === dayText(last)) return dayMonthYear.format(first)
  if (first.getFullYear() !== last.getFullYear()) return `${dayMonthYear.format(first)} – ${dayMonthYear.format(last)}`
  if (first.getMonth() !== last.getMonth()) return `${dayMonth.format(first)} – ${dayMonthYear.format(last)}`
  return `${first.getDate()} – ${dayMonthYear.format(last)}`
}

/** What the range button says: the menu's words, or the dates once ← has stepped back. */
export function describe(range: Range, now: Date): string {
  const span = spanOf(range, now)
  const start = span.start ?? now
  const lastDay = dayOf(span.end, -1)
  if ("from" in range) return days(start, lastDay)
  if (range.step === 0) return LABEL[range.preset]
  switch (range.preset) {
    case "today":
      return range.step === -1 ? "Yesterday" : weekdayDayMonth.format(start)
    case "24h":
      return `${dayMonthHour.format(start)} – ${dayMonthHour.format(span.end)}`
    case "month":
      return monthYear.format(start)
    case "year":
      return String(start.getFullYear())
    case "6m":
    case "12m": {
      const lastMonth = monthOf(span.end, -1)
      return start.getFullYear() === lastMonth.getFullYear()
        ? `${shortMonth.format(start)} – ${shortMonthYear.format(lastMonth)}`
        : `${shortMonthYear.format(start)} – ${shortMonthYear.format(lastMonth)}`
    }
    default:
      return days(start, lastDay)
  }
}
