// Wall-clock time in a time zone, for the alerts' schedules and quiet hours (Settings → time zone).
// The numbers themselves are counted in India's days, like the app's counter; only "at 21:00" and
// "from 23:00 to 08:00" follow the time zone.

export const DEFAULT_TZ = "Asia/Kolkata"
const WEEKDAY = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }
const formats = new Map()

/** A time zone's name, if the runtime knows it. */
export function isTimeZone(tz) {
  if (typeof tz !== "string" || tz.length > 64) return false
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz })
    return true
  } catch {
    return false
  }
}

/** The date and time on a wall clock in `tz` at `at` (seconds): month 1–12, weekday 0 = Sunday. */
export function wallClock(tz, at) {
  if (!formats.has(tz)) {
    formats.set(
      tz,
      new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", weekday: "short" }),
    )
  }
  const parts = Object.fromEntries(formats.get(tz).formatToParts(new Date(at * 1000)).map((p) => [p.type, p.value]))
  return { year: +parts.year, month: +parts.month, day: +parts.day, hour: +parts.hour, minute: +parts.minute, weekday: WEEKDAY[parts.weekday] }
}

/** Seconds `tz` is ahead of UTC at `at`. */
function offset(tz, at) {
  const c = wallClock(tz, at)
  return Date.UTC(c.year, c.month - 1, c.day, c.hour, c.minute) / 1000 - Math.floor(at / 60) * 60
}

/**
 * The moment a wall clock in `tz` shows this date and time. Days and months past their end roll over
 * (day 0 is the last day of the month before), as in Date.UTC.
 */
export function momentOf(tz, year, month, day, hour, minute) {
  const asUtc = Date.UTC(year, month - 1, day, hour, minute) / 1000
  const first = asUtc - offset(tz, asUtc)
  return asUtc - offset(tz, first)
}

const minutesOf = (time) => {
  const [h, m] = time.split(":").map(Number)
  return h * 60 + m
}

/** The last moment a schedule was due, at or before `at`. */
export function lastDue({ every, time, weekday = 1, monthday = 1 }, at, tz = DEFAULT_TZ) {
  const [h, m] = time.split(":").map(Number)
  const c = wallClock(tz, at)
  if (every === "day") {
    const today = momentOf(tz, c.year, c.month, c.day, h, m)
    return today <= at ? today : momentOf(tz, c.year, c.month, c.day - 1, h, m)
  }
  if (every === "week") {
    const back = (c.weekday - weekday + 7) % 7
    const day = momentOf(tz, c.year, c.month, c.day - back, h, m)
    return day <= at ? day : momentOf(tz, c.year, c.month, c.day - back - 7, h, m)
  }
  const day = momentOf(tz, c.year, c.month, monthday, h, m)
  return day <= at ? day : momentOf(tz, c.year, c.month - 1, monthday, h, m)
}

/**
 * When quiet hours `{ from, to }` (like 23:00 to 08:00, over midnight or not) end, if `at` is inside
 * them; null if it isn't.
 */
export function quietUntil(quiet, at, tz = DEFAULT_TZ) {
  if (!quiet) return null
  const c = wallClock(tz, at)
  const now = c.hour * 60 + c.minute
  const from = minutesOf(quiet.from)
  const to = minutesOf(quiet.to)
  const inside = from < to ? now >= from && now < to : now >= from || now < to
  if (!inside) return null
  const [h, m] = quiet.to.split(":").map(Number)
  const end = momentOf(tz, c.year, c.month, c.day, h, m)
  return end > at ? end : momentOf(tz, c.year, c.month, c.day + 1, h, m)
}

export const isTime = (text) => typeof text === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(text)
