// The website's numbers for the admin panel (/admin/api/website/*), counted by SQL from the site's
// own copy of its visits (worker/hits.js, table `hits`) for the range and filters each page asks for.
// Only fixed words from this file go into the SQL; everything a page sends is checked, then bound.

/** What a table can be broken down by (and a filter can test): its SQL, from one hit. */
const SEARCH = ["google", "bing.com", "duckduckgo.com", "yandex", "baidu.com", "ecosia.org", "search.brave.com", "search.yahoo.com", "yahoo.com", "startpage.com", "qwant.com", "naver.com"]
const SOCIAL = [
  "reddit.com", "youtube.com", "youtu.be", "t.co", "x.com", "twitter.com", "facebook.com", "instagram.com", "linkedin.com", "lnkd.in", "tiktok.com",
  "discord.com", "discordapp.com", "threads.net", "bsky.app", "mastodon.social", "news.ycombinator.com", "pinterest.com", "quora.com", "t.me", "whatsapp.com",
]
const AI = ["chatgpt.com", "chat.openai.com", "openai.com", "perplexity.ai", "claude.ai", "gemini.google.com", "copilot.microsoft.com", "deepseek.com", "grok.com", "meta.ai", "you.com", "phind.com"]

/** `referrer` is the site, or one of its own: `google` matches google.com, google.co.in, news.google.com. */
const siteIn = (sites) =>
  sites
    .map((site) => (site.includes(".") ? `referrer = '${site}' OR referrer LIKE '%.${site}'` : `referrer LIKE '${site}.%' OR referrer LIKE '%.${site}.%'`))
    .join(" OR ")
const wordIn = (column, words) => `${column} IN (${words.map((word) => `'${word}'`).join(", ")})`

/** Where a visit came from, in a few words. UTM words win over the site they came through. */
const CHANNEL = `CASE
  WHEN ${wordIn("utm_medium", ["cpc", "ppc", "paid", "ads", "paidsearch", "paid-social", "display"])} THEN 'Paid'
  WHEN ${wordIn("utm_medium", ["email", "newsletter"])} THEN 'Email'
  WHEN ${siteIn(AI)} OR ${wordIn("utm_source", ["chatgpt", "chatgpt.com", "perplexity", "claude", "gemini", "copilot"])} THEN 'AI'
  WHEN ${siteIn(SEARCH)} OR ${wordIn("utm_medium", ["search", "organic"])} THEN 'Search'
  WHEN ${siteIn(SOCIAL)} OR ${wordIn("utm_medium", ["social", "post", "video", "comment", "dm", "bio"])} THEN 'Social'
  WHEN referrer IS NULL AND utm_source IS NULL THEN 'Direct'
  ELSE 'Referral'
END`

export const FIELDS = {
  path: "path",
  referrer: "referrer",
  channel: CHANNEL,
  utm_source: "utm_source",
  utm_medium: "utm_medium",
  utm_campaign: "utm_campaign",
  country: "country",
  // A state is only itself in its country: "IN|Gujarat".
  region: "country || '|' || region",
  city: "CASE WHEN city IS NULL THEN NULL ELSE country || '|' || COALESCE(region, '') || '|' || city END",
  browser: "browser",
  os: "os",
  device: "device",
  language: "language",
  event: "name",
}

/** The tables a page can ask for: the fields, plus a visit's first and last page. */
const TABLES = [...Object.keys(FIELDS), "entry", "exit"]

const OPS = {
  is: (sql) => `(${sql}) = ?`,
  not: (sql) => `(${sql}) IS NOT ?`,
  has: (sql) => `(${sql}) LIKE ? ESCAPE '\\'`,
  hasnt: (sql) => `((${sql}) IS NULL OR (${sql}) NOT LIKE ? ESCAPE '\\')`,
}

/** Thirty minutes: what "here now" means, and Realtime's window. */
const NOW_WINDOW = 30 * 60
const MAX_FILTERS = 10

/**
 * A page's question: the range (from admin.js's readSpan), the browser's distance from UTC, and its
 * filters (`f=country:is:IN`, `match=any`). Null when any of it is wrong.
 * @param {URLSearchParams} search
 * @param {{ start: number | null, end: number, unit: string } | null} span
 */
export function readQuestion(search, span) {
  if (!span) return null
  const tz = Number(search.get("tz") ?? "0")
  if (!Number.isInteger(tz) || tz < -840 || tz > 840) return null
  const filters = []
  for (const text of search.getAll("f")) {
    const [field, op, ...rest] = text.split(":")
    const value = rest.join(":")
    if (!Object.hasOwn(FIELDS, field) || !Object.hasOwn(OPS, op) || value.length > 300) return null
    if ((op === "has" || op === "hasnt") && value === "") return null
    filters.push({ field, op, value })
  }
  if (filters.length > MAX_FILTERS) return null
  const match = search.get("match") ?? "all"
  if (match !== "all" && match !== "any") return null
  return { span, tz: tz * 60, filters, match }
}

/**
 * The WHERE part for a range and the filters, and what it binds. An empty value is "none": `is` → IS
 * NULL, `not` → IS NOT NULL.
 */
export function where({ filters, match }, from, to) {
  const parts = ["at >= ?", "at < ?"]
  const binds = [from, to]
  const tests = filters.map(({ field, op, value }) => {
    const sql = FIELDS[field]
    if (value === "" && op === "is") return `(${sql}) IS NULL`
    if (value === "" && op === "not") return `(${sql}) IS NOT NULL`
    binds.push(op === "has" || op === "hasnt" ? `%${value.replace(/[\\%_]/g, (c) => `\\${c}`)}%` : value)
    return OPS[op](sql)
  })
  if (tests.length) parts.push(`(${tests.join(match === "any" ? " OR " : " AND ")})`)
  return { sql: parts.join(" AND "), binds }
}

/** The start of the hour, day or month `at` is in, for a browser `tz` seconds from UTC. */
function bucketOf(at, unit, tz) {
  if (unit === "hour") return Math.floor((at + tz) / 3600) * 3600 - tz
  if (unit === "day") return Math.floor((at + tz) / 86400) * 86400 - tz
  const local = new Date((at + tz) * 1000)
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) / 1000 - tz
}
function nextBucket(at, unit, tz) {
  if (unit === "hour") return at + 3600
  if (unit === "day") return at + 86400
  const local = new Date((at + tz) * 1000)
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, 1) / 1000 - tz
}
/** The same, in SQL (for GROUP BY). */
function bucketSql(unit, tz) {
  if (unit === "hour") return `((at + ${tz}) / 3600) * 3600 - ${tz}`
  if (unit === "day") return `((at + ${tz}) / 86400) * 86400 - ${tz}`
  return `CAST(strftime('%s', strftime('%Y-%m-01', at + ${tz}, 'unixepoch')) AS INTEGER) - ${tz}`
}

export const SUMMARY = `SELECT COUNT(DISTINCT visitor) AS visitors, COUNT(*) AS visits, COALESCE(SUM(views), 0) AS views,
  COALESCE(SUM(events), 0) AS events, COALESCE(SUM(views = 1), 0) AS bounces, COALESCE(SUM(last - first), 0) AS time
  FROM (SELECT visitor, SUM(name IS NULL) AS views, SUM(name IS NOT NULL) AS events, MIN(at) AS first, MAX(at) AS last
  FROM hits WHERE %WHERE% GROUP BY visit)`

/** Numbers come back from D1 as they are; this keeps only what a page needs. */
const summary = (row) => ({
  visitors: row?.visitors ?? 0,
  visits: row?.visits ?? 0,
  views: row?.views ?? 0,
  events: row?.events ?? 0,
  bounces: row?.bounces ?? 0,
  time: row?.time ?? 0,
})

const results = (result) => result?.results ?? []

/**
 * The time the range really covers: "all time" starts at the first hit; nothing after now.
 * @param {D1Database} db
 */
export async function covered(db, question) {
  const first = await db.prepare("SELECT MIN(at) AS at FROM hits").first()
  const since = first?.at ?? null
  const { span } = question
  const from = span.start ?? (since === null ? span.end : bucketOf(since, span.unit, question.tz))
  return { since, from, to: span.end }
}

/** The headline numbers, the same for the range before, and the chart. */
export async function overview(db, question, at) {
  const { since, from, to } = await covered(db, question)
  const { unit } = question.span
  const now = where(question, from, to)
  const length = to - from
  const before = question.span.start === null ? null : where(question, from - length, from)
  const statements = [
    db.prepare(SUMMARY.replace("%WHERE%", now.sql)).bind(...now.binds),
    db.prepare(
      `SELECT ${bucketSql(unit, question.tz)} AS at, COUNT(DISTINCT visitor) AS visitors, COUNT(DISTINCT visit) AS visits,
       SUM(name IS NULL) AS views FROM hits WHERE ${now.sql} GROUP BY 1`,
    ).bind(...now.binds),
    db.prepare("SELECT COUNT(DISTINCT visitor) AS n FROM hits WHERE at >= ?").bind(at - NOW_WINDOW),
  ]
  if (before) statements.push(db.prepare(SUMMARY.replace("%WHERE%", before.sql)).bind(...before.binds))
  const [current, points, here, earlier] = await db.batch(statements)
  const byAt = new Map(results(points).map((p) => [p.at, p]))
  const chart = []
  for (let b = bucketOf(from, unit, question.tz); b < to && b <= at; b = nextBucket(b, unit, question.tz)) {
    const p = byAt.get(b)
    chart.push({ at: b, visitors: p?.visitors ?? 0, visits: p?.visits ?? 0, views: p?.views ?? 0 })
    if (chart.length > 2000) break
  }
  return {
    at,
    since,
    range: { from, to, unit },
    here: results(here)[0]?.n ?? 0,
    now: summary(results(current)[0]),
    before: earlier ? summary(results(earlier)[0]) : null,
    chart,
  }
}

/**
 * One table: each value of `field` with its visitors, visits, views and events, biggest first, plus
 * the range's totals (for shares). `entry` and `exit`: the first and last page of each visit.
 */
export async function table(db, question, field, limit) {
  if (!TABLES.includes(field)) return null
  const { from, to } = await covered(db, question)
  const range = where(question, from, to)
  let rows
  if (field === "entry" || field === "exit") {
    rows = db.prepare(
      `SELECT path AS value, COUNT(DISTINCT visitor) AS visitors, COUNT(*) AS visits, COUNT(*) AS views, 0 AS events
       FROM (SELECT visitor, path, ROW_NUMBER() OVER (PARTITION BY visit ORDER BY at ${field === "entry" ? "ASC" : "DESC"}) AS place
       FROM hits WHERE name IS NULL AND ${range.sql}) WHERE place = 1 GROUP BY path ORDER BY visits DESC, value LIMIT ?`,
    )
  } else {
    const order = field === "event" ? "events DESC" : field === "path" ? "views DESC, visitors DESC" : "visitors DESC, views DESC"
    rows = db.prepare(
      `SELECT ${FIELDS[field]} AS value, COUNT(DISTINCT visitor) AS visitors, COUNT(DISTINCT visit) AS visits,
       SUM(name IS NULL) AS views, SUM(name IS NOT NULL) AS events FROM hits WHERE ${range.sql}
       ${field === "event" ? "AND name IS NOT NULL" : field === "path" ? "AND name IS NULL" : ""}
       GROUP BY 1 ORDER BY ${order}, value LIMIT ?`,
    )
  }
  const [list, total] = await db.batch([
    rows.bind(...range.binds, limit + 1),
    db.prepare(SUMMARY.replace("%WHERE%", range.sql)).bind(...range.binds),
  ])
  const all = results(list)
  return { field, rows: all.slice(0, limit), more: all.length > limit, total: summary(results(total)[0]) }
}

/** Visitors in each hour of each day of the week (0 is Sunday), in the browser's time. */
export async function hours(db, question) {
  const { from, to } = await covered(db, question)
  const range = where(question, from, to)
  const { results: cells } = await db
    .prepare(
      `SELECT CAST(strftime('%w', at + ${question.tz}, 'unixepoch') AS INTEGER) AS day, ((at + ${question.tz}) % 86400 + 86400) % 86400 / 3600 AS hour,
       COUNT(DISTINCT visitor) AS visitors, SUM(name IS NULL) AS views FROM hits WHERE ${range.sql} GROUP BY 1, 2`,
    )
    .bind(...range.binds)
    .all()
  return { cells }
}

/** Events over the range (the chart), and each detail of one event with how often it came. */
export async function events(db, question, name, at) {
  const { from, to } = await covered(db, question)
  const { unit } = question.span
  const range = where(question, from, to)
  const statements = [
    db.prepare(
      `SELECT ${bucketSql(unit, question.tz)} AS at, COUNT(*) AS events, COUNT(DISTINCT visitor) AS visitors FROM hits
       WHERE name IS NOT NULL ${name === null ? "" : "AND name = ?"} AND ${range.sql} GROUP BY 1`,
    ).bind(...(name === null ? [] : [name]), ...range.binds),
  ]
  if (name !== null) {
    statements.push(
      db.prepare(
        `SELECT detail.key AS key, detail.value AS value, COUNT(*) AS events, COUNT(DISTINCT visitor) AS visitors
         FROM hits, json_each(hits.data) AS detail WHERE name = ? AND ${range.sql}
         GROUP BY 1, 2 ORDER BY 1, events DESC, 2 LIMIT 500`,
      ).bind(name, ...range.binds),
    )
  }
  const [points, details] = await db.batch(statements)
  const byAt = new Map(results(points).map((p) => [p.at, p]))
  const chart = []
  for (let b = bucketOf(from, unit, question.tz); b < to && b <= at; b = nextBucket(b, unit, question.tz)) {
    chart.push({ at: b, events: byAt.get(b)?.events ?? 0, visitors: byAt.get(b)?.visitors ?? 0 })
    if (chart.length > 2000) break
  }
  return { range: { from, to, unit }, name, chart, details: details ? results(details).map((d) => ({ ...d, value: String(d.value) })) : null }
}

const PAGE_OF_VISITS = 50

/**
 * Visits with a hit in the range that matches the filters, the last seen first, `PAGE_OF_VISITS` at
 * a time. `after`: the last one of the page before (`<last>:<visit>`). Each visit is shown whole.
 */
export async function visits(db, question, after) {
  const { from, to } = await covered(db, question)
  const range = where(question, from, to)
  const [lastAt, lastVisit] = after ? [Number(after.split(":")[0]), after.split(":")[1]] : [null, null]
  const { results: rows } = await db
    .prepare(
      `WITH chosen AS (SELECT visit, MAX(at) AS seen FROM hits WHERE ${range.sql} GROUP BY visit
         ${lastAt === null ? "" : "HAVING seen < ? OR (seen = ? AND visit < ?)"} ORDER BY seen DESC, visit DESC LIMIT ?)
       SELECT h.visit AS visit, MIN(h.at) AS first, MAX(h.at) AS last, SUM(h.name IS NULL) AS views, SUM(h.name IS NOT NULL) AS events,
         MAX(h.visitor) AS visitor, MAX(h.country) AS country, MAX(h.region) AS region, MAX(h.city) AS city, MAX(h.browser) AS browser,
         MAX(h.os) AS os, MAX(h.device) AS device, MAX(h.language) AS language, MAX(h.referrer) AS referrer,
         MAX(h.utm_source) AS utm_source, MAX(h.utm_medium) AS utm_medium, MAX(h.utm_campaign) AS utm_campaign,
         (SELECT path FROM hits e WHERE e.visit = h.visit AND e.name IS NULL ORDER BY e.at LIMIT 1) AS entry,
         (SELECT COUNT(DISTINCT visit) FROM hits o WHERE o.visitor = MAX(h.visitor) AND o.at <= MIN(h.at)) AS nth,
         chosen.seen AS seen
       FROM hits h JOIN chosen ON chosen.visit = h.visit GROUP BY h.visit ORDER BY chosen.seen DESC, h.visit DESC`,
    )
    .bind(...range.binds, ...(lastAt === null ? [] : [lastAt, lastAt, lastVisit]), PAGE_OF_VISITS + 1)
    .all()
  const page = rows.slice(0, PAGE_OF_VISITS).map(({ visitor, ...visit }) => ({ ...visit, visitor: String(visitor).slice(0, 6) }))
  const last = rows.length > PAGE_OF_VISITS ? rows[PAGE_OF_VISITS - 1] : null
  return { visits: page, next: last ? `${last.seen}:${last.visit}` : null }
}

/** Everything one visit did, in order. */
export async function visit(db, id) {
  const { results: steps } = await db.prepare("SELECT at, path, name, data FROM hits WHERE visit = ? ORDER BY at LIMIT 300").bind(id).all()
  return { visit: id, steps: steps.map(({ data, ...step }) => ({ ...step, data: data ? JSON.parse(data) : null })) }
}

/** The last 30 minutes: who's here, each minute, and the newest hits. Filters don't apply. */
export async function realtime(db, at) {
  const from = at - NOW_WINDOW
  const top = (sql, order) =>
    db.prepare(`SELECT ${sql} AS value, COUNT(DISTINCT visitor) AS visitors, SUM(name IS NULL) AS views FROM hits WHERE at >= ? GROUP BY 1 ORDER BY ${order}, 1 LIMIT 8`).bind(from)
  const [now, minutes, feed, pages, sources, countries] = await db.batch([
    db.prepare(SUMMARY.replace("%WHERE%", "at >= ?")).bind(from),
    db.prepare("SELECT at / 60 * 60 AS at, COUNT(DISTINCT visitor) AS visitors, SUM(name IS NULL) AS views FROM hits WHERE at >= ? GROUP BY 1").bind(from),
    db.prepare(
      `SELECT at, visit, visitor, path, name, data, referrer, utm_source, country, region, city, browser, os, device
       FROM hits WHERE at >= ? ORDER BY at DESC LIMIT 60`,
    ).bind(from),
    top("path", "views DESC"),
    top("COALESCE(referrer, utm_source)", "visitors DESC"),
    top("country", "visitors DESC"),
  ])
  const byAt = new Map(results(minutes).map((m) => [m.at, m]))
  const chart = []
  for (let m = Math.floor(from / 60) * 60 + 60; m <= at; m += 60) chart.push({ at: m, visitors: byAt.get(m)?.visitors ?? 0, views: byAt.get(m)?.views ?? 0 })
  return {
    at,
    now: summary(results(now)[0]),
    chart,
    feed: results(feed).map(({ visitor, visit, data, ...hit }) => ({
      ...hit,
      visitor: String(visitor).slice(0, 6),
      visit: String(visit),
      data: data ? JSON.parse(data) : null,
    })),
    pages: results(pages),
    sources: results(sources),
    countries: results(countries),
  }
}

/** The days after a first visit that the came-back grid shows. */
export const BACK_ON = [1, 2, 3, 4, 5, 6, 7, 14, 21, 28]

/**
 * Came back: visitors whose first visit (that matched the filters) was on each day of the range, and
 * how many of them came again 1, 2 … 28 days later, in the browser's days. A visitor's code changes
 * every month, so a return in the next month looks like someone new.
 */
export async function retention(db, question, at) {
  const { from, to } = await covered(db, question)
  const range = where(question, from, to)
  const tz = question.tz
  const day = `((at + ${tz}) / 86400)`
  const { results } = await db
    .prepare(
      `WITH firsts AS (SELECT visitor, MIN(${day}) AS first FROM hits WHERE ${range.sql} GROUP BY visitor),
       cohort AS (SELECT f.visitor, f.first FROM firsts f WHERE NOT EXISTS (SELECT 1 FROM hits o WHERE o.visitor = f.visitor AND o.at < ?)),
       back AS (SELECT DISTINCT h.visitor, ((h.at + ${tz}) / 86400) - c.first AS after FROM hits h JOIN cohort c ON c.visitor = h.visitor
         WHERE h.at >= ? AND ((h.at + ${tz}) / 86400) - c.first IN (${BACK_ON.join(", ")}))
       SELECT c.first AS first, (SELECT COUNT(*) FROM cohort w WHERE w.first = c.first) AS size, b.after AS after, COUNT(DISTINCT b.visitor) AS n
       FROM cohort c LEFT JOIN back b ON b.visitor = c.visitor GROUP BY 1, 3`,
    )
    .bind(...range.binds, from, from)
    .all()
  const today = Math.floor((at + tz) / 86400)
  const days = new Map()
  for (const row of results) {
    const entry = days.get(row.first) ?? { at: row.first * 86400 - tz, size: row.size, back: {} }
    if (row.after !== null) entry.back[row.after] = row.n
    days.set(row.first, entry)
  }
  return {
    after: BACK_ON,
    days: [...days.entries()]
      .sort((a, b) => b[0] - a[0])
      .slice(0, 92)
      .map(([first, entry]) => ({
        ...entry,
        // Days that haven't come yet are null, not 0.
        back: Object.fromEntries(BACK_ON.map((n) => [n, first + n > today ? null : (entry.back[n] ?? 0)])),
      })),
  }
}
