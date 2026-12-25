// The site's own copy of what goes to Umami: each page view and event, for the admin panel. Umami's
// free plan has no way to read its numbers back, so the Worker keeps this copy as it passes each one
// on. What is kept and what never is: ANALYTICS.md, and the privacy page. Tables: migrations/0002.

/** Raw hits are kept this long (13 months); after that, only daily totals. */
export const KEEP_FOR = 395 * 86400
/** Hits less than this far apart are one visit, as Umami counts them. */
const ONE_VISIT = 30 * 60
const INDIA = 5.5 * 3600

/**
 * The events the site sends (ANALYTICS.md) and the details each may have. Anything else is not kept:
 * a new event must be added here and there.
 * @type {Record<string, string[]>}
 */
export const EVENTS = {
  download: ["system", "version", "button"],
  outbound: ["to", "button"],
  click: ["button"],
  "demo-task": ["task"],
  "demo-done": [],
  "faq-open": ["question"],
  copy: ["what"],
  "invite-help": ["problem"],
  "invite-mods": ["kind"],
  scroll: ["depth"],
  "not-found": [],
}

/** Robots, crawlers and test browsers: they open pages too, but aren't visitors. */
export const NOT_A_PERSON = /bot|crawl|spider|slurp|headless|lighthouse|preview|fetch|curl|wget|python|node|go-http|java\//i

/** @param {unknown} text @param {number} most */
const short = (text, most) => (typeof text === "string" && text ? text.slice(0, most) : null)
const WORD = /^[\w.-]{1,60}$/

/** @param {string} ua */
export function browserOf(ua) {
  if (/Edg(A|iOS)?\//.test(ua)) return "Edge"
  if (/OPR\/|Opera/.test(ua)) return "Opera"
  if (/SamsungBrowser\//.test(ua)) return "Samsung Internet"
  if (/Firefox\/|FxiOS\//.test(ua)) return "Firefox"
  if (/Chrome\/|CriOS\//.test(ua)) return "Chrome"
  if (/Safari\//.test(ua) && /Version\//.test(ua)) return "Safari"
  return "Other"
}

/** @param {string} ua */
export function systemOf(ua) {
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS"
  if (/Android/.test(ua)) return "Android"
  if (/CrOS/.test(ua)) return "ChromeOS"
  if (/Windows/.test(ua)) return "Windows"
  if (/Mac OS X|Macintosh/.test(ua)) return "macOS"
  if (/Linux/.test(ua)) return "Linux"
  return "Other"
}

/** @param {string} ua */
export function deviceOf(ua) {
  if (/iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) return "tablet"
  if (/Mobi|iPhone|iPod/.test(ua)) return "phone"
  return "computer"
}

/**
 * What of one message to Umami is kept, or null if none of it is: not a page view or a listed event,
 * from another site, a robot, or a browser that asked not to be followed.
 * @param {unknown} message what the tracker sent: `{ type, payload }`
 * @param {Request} request
 */
export function readHit(message, request) {
  if (!message || typeof message !== "object") return null
  const { type, payload: p } = /** @type {{ type?: unknown, payload?: any }} */ (message)
  // Speed ("performance"), script errors ("error") and "identify" go to Umami only.
  if (type !== "event" || !p || typeof p !== "object") return null
  const site = new URL(request.url)
  if (p.hostname !== site.hostname) return null
  if (request.headers.get("sec-gpc") === "1" || request.headers.get("dnt") === "1") return null
  const ua = request.headers.get("user-agent") ?? ""
  if (!ua || NOT_A_PERSON.test(ua)) return null

  let page
  try {
    page = new URL(String(p.url ?? ""), site.origin)
  } catch {
    return null
  }
  if (page.origin !== site.origin) return null
  const path = page.pathname.slice(0, 300)
  if (path === "/admin" || path.startsWith("/admin/") || path.startsWith("/admin.")) return null
  const utm = (name) => {
    const word = page.searchParams.get(`utm_${name}`)?.toLowerCase()
    return word && WORD.test(word) ? word : null
  }

  let name = null
  let data = null
  if (p.name !== undefined && p.name !== null && p.name !== "") {
    if (typeof p.name !== "string" || !Object.hasOwn(EVENTS, p.name)) return null
    name = p.name
    const details = {}
    for (const key of EVENTS[name]) {
      const value = p.data?.[key]
      if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") details[key] = String(value).slice(0, 120)
    }
    data = Object.keys(details).length ? JSON.stringify(details) : null
  }

  const cf = /** @type {any} */ (request).cf ?? {}
  const language = typeof p.language === "string" && /^[a-z]{2,3}(-[a-z0-9]{2,8}){0,2}$/i.test(p.language) ? p.language : null
  return {
    path,
    referrer: referrerOf(p.referrer, site.hostname),
    utm_source: utm("source"),
    utm_medium: utm("medium"),
    utm_campaign: utm("campaign"),
    country: typeof cf.country === "string" && /^[A-Z]{2}$/.test(cf.country) ? cf.country : null,
    region: short(cf.region, 60),
    city: short(cf.city, 60),
    browser: browserOf(ua),
    os: systemOf(ua),
    device: deviceOf(ua),
    language,
    name,
    data,
  }
}

/** Only the other site's name, without "www.". This site's own pages come as a bare path: none. */
function referrerOf(text, ownHost) {
  if (typeof text !== "string" || !text || text.startsWith("/")) return null
  try {
    const { protocol, hostname } = new URL(text)
    if (protocol !== "http:" && protocol !== "https:") return null
    const host = hostname.replace(/^www\./, "").slice(0, 100)
    return host && host !== ownHost ? host : null
  } catch {
    return null
  }
}

/** India's month, like 2026-12: when visitor codes change. */
const monthOf = (at) => new Date((at + INDIA) * 1000).toISOString().slice(0, 7)

const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("")
const randomHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)))

/** This isolate's copy of the month's salt, so most hits don't have to read it. */
let known = { month: "", salt: "" }

/**
 * This month's salt: made the first time it's needed, and every other month's deleted then.
 * @param {D1Database} db
 */
async function saltFor(db, month) {
  if (known.month === month) return known.salt
  let row = await db.prepare("SELECT salt FROM salts WHERE month = ?").bind(month).first()
  if (!row) {
    await db.batch([
      db.prepare("INSERT INTO salts VALUES (?, ?) ON CONFLICT DO NOTHING").bind(month, randomHex(32)),
      db.prepare("DELETE FROM salts WHERE month <> ?").bind(month),
    ])
    row = await db.prepare("SELECT salt FROM salts WHERE month = ?").bind(month).first()
  }
  known = { month, salt: String(row?.salt) }
  return known.salt
}

/** For tests: forget the salt this isolate remembers. */
export const forgetSalt = () => (known = { month: "", salt: "" })

/**
 * Saves one hit. The visitor code is made from the internet address and the browser's text with the
 * month's salt, then both are dropped: neither is ever saved.
 * @param {D1Database} db
 * @param {NonNullable<ReturnType<typeof readHit>>} hit
 * @param {{ ip: string, ua: string, at: number }} who
 */
export async function keepHit(db, hit, { ip, ua, at }) {
  const salt = await saltFor(db, monthOf(at))
  const visitor = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}\n${ip}\n${ua}`))).slice(0, 32)
  const last = await db
    .prepare("SELECT at, visit, referrer, utm_source, utm_medium, utm_campaign FROM hits WHERE visitor = ? ORDER BY at DESC LIMIT 1")
    .bind(visitor)
    .first()
  const same = last && at - Number(last.at) < ONE_VISIT
  const visit = same ? String(last.visit) : randomHex(16)
  // A visit came from one place: its later pages (reached inside the site, so with no site or UTM
  // words of their own) keep the first page's.
  if (same && !hit.referrer && !hit.utm_source && !hit.utm_medium && !hit.utm_campaign) {
    hit = { ...hit, referrer: last.referrer, utm_source: last.utm_source, utm_medium: last.utm_medium, utm_campaign: last.utm_campaign }
  }
  await db
    .prepare(
      `INSERT INTO hits (at, visitor, visit, path, referrer, utm_source, utm_medium, utm_campaign, country, region, city,
       browser, os, device, language, name, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(at, visitor, visit, hit.path, hit.referrer, hit.utm_source, hit.utm_medium, hit.utm_campaign, hit.country, hit.region,
      hit.city, hit.browser, hit.os, hit.device, hit.language, hit.name, hit.data)
    .run()
}

/**
 * What `days` keeps of each hit, per field: the value, and where it's read from. Fixed words only:
 * they go into the SQL. `detail`: each detail of an event on its own, like `download system=windows`.
 */
const DAY_FIELDS = {
  all: { value: "''" },
  path: { value: "path" },
  referrer: { value: "referrer" },
  country: { value: "country" },
  region: { value: "country || ' ' || region" },
  city: { value: "country || ' ' || region || ' ' || city" },
  browser: { value: "browser" },
  os: { value: "os" },
  device: { value: "device" },
  language: { value: "language" },
  utm_source: { value: "utm_source" },
  utm_medium: { value: "utm_medium" },
  utm_campaign: { value: "utm_campaign" },
  event: { value: "name" },
  detail: { value: "name || ' ' || detail.key || '=' || detail.value", from: "hits, json_each(hits.data) AS detail" },
}

/**
 * Once a day: hits older than 13 months become daily totals, then are deleted, whole days at a time.
 * Old salts go too (normally the month's first hit already deleted them).
 * @param {D1Database} db
 */
export async function tidy(db, at) {
  const today = Math.floor((at + INDIA) / 86400)
  const before = (today - Math.ceil(KEEP_FOR / 86400)) * 86400 - INDIA
  const totals = Object.entries(DAY_FIELDS).map(([field, { value, from = "hits" }]) =>
    db
      .prepare(
        `INSERT INTO days SELECT (at + ${INDIA}) / 86400, ?1, ${value}, SUM(name IS NULL), COUNT(DISTINCT visitor), COUNT(DISTINCT visit),
         SUM(name IS NOT NULL) FROM ${from} WHERE at < ?2 AND ${value} IS NOT NULL GROUP BY 1, 3 ON CONFLICT DO NOTHING`,
      )
      .bind(field, before),
  )
  await db.batch([
    ...totals,
    db.prepare("DELETE FROM hits WHERE at < ?").bind(before),
    db.prepare("DELETE FROM salts WHERE month <> ?").bind(monthOf(at)),
  ])
}
