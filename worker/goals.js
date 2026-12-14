// The admin panel's goals (table `goals`, worker/migrations/0003_goals.sql) and its Home page. A goal
// counts one number over the last few days (or everything so far) and compares it with its target.
// The app's numbers come from the counter Worker (env.COUNTER), the website's from its own copy (`hits`).
// Days are India's, like the counter's.

import { EVENTS } from "./hits.js"

const INDIA = 19800
const DAY = 86400
const dayOf = (at) => Math.floor((at + INDIA) / DAY)
/** Midnight in India, at the start of the day `at` is in. */
const midnight = (at) => dayOf(at) * DAY - INDIA

/**
 * What a goal can count. `most`: the most days it can be counted over (the counter can only count
 * each PC once over 31 days or less, or over all time).
 */
export const METRICS = {
  "app.active": { name: "PCs that opened Oreyard", group: "App", most: 31 },
  "app.new": { name: "New PCs", group: "App" },
  "app.started": { name: "Worlds started", group: "App" },
  "app.joined": { name: "Friends joined", group: "App" },
  "app.downloads": { name: "Downloads from GitHub", group: "App" },
  "site.visitors": { name: "Website visitors", group: "Website" },
  "site.visits": { name: "Website visits", group: "Website" },
  "site.views": { name: "Website page views", group: "Website" },
  ...Object.fromEntries(Object.keys(EVENTS).map((name) => [`site.event.${name}`, { name: `Website event “${name}”`, group: "Website" }])),
}

const MAX_GOALS = 50

/** A goal as the panel sends it, checked; or the word for what's wrong. */
export function readGoal(body) {
  if (!body || typeof body !== "object") return "bad-goal"
  const name = typeof body.name === "string" ? body.name.trim() : ""
  if (!name || name.length > 80) return "bad-name"
  const metric = METRICS[body.metric]
  if (typeof body.metric !== "string" || !Object.hasOwn(METRICS, body.metric)) return "bad-metric"
  const days = body.days ?? null
  if (days !== null && (!Number.isInteger(days) || days < 1 || days > 365)) return "bad-days"
  if (days !== null && metric.most && days > metric.most) return "bad-days"
  const target = body.target
  if (!Number.isInteger(target) || target < 1 || target > 1e9) return "bad-target"
  const deadline = body.deadline ?? null
  if (deadline !== null && !isDay(deadline)) return "bad-deadline"
  return { name, metric: body.metric, days, target, deadline }
}

/** A real day written 2027-01-31. */
function isDay(text) {
  if (typeof text !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const date = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text
}

/**
 * The numbers goals and Home need, each asked for once per answer: the counter's for a number of
 * days (null: all of them), and the site's.
 */
function numbers(env, at) {
  const end = midnight(at) + DAY
  const app = new Map()
  const readApp = (days) => {
    const key = days ?? "all"
    if (!app.has(key)) {
      if (!env.COUNTER) app.set(key, Promise.reject(new Error("no-counter")))
      else app.set(key, env.COUNTER.read({ start: days === null ? null : end - days * DAY, end, unit: "day" }))
      app.get(key).catch(() => {})
    }
    return app.get(key)
  }
  const readSite = async (metric, days) => {
    const count = async (from, to) => {
      if (metric.startsWith("site.event.")) {
        const row = await env.VISITS.prepare("SELECT COUNT(*) AS n FROM hits WHERE name = ? AND at >= ? AND at < ?").bind(metric.slice(11), from, to).first()
        return row?.n ?? 0
      }
      const row = await env.VISITS.prepare(
        "SELECT COUNT(DISTINCT visitor) AS visitors, COUNT(DISTINCT visit) AS visits, COALESCE(SUM(name IS NULL), 0) AS views FROM hits WHERE at >= ? AND at < ?",
      )
        .bind(from, to)
        .first()
      return row?.[metric.slice(5)] ?? 0
    }
    if (days === null) return { now: await count(0, end), before: null }
    const from = end - days * DAY
    const [now, before] = await Promise.all([count(from, end), count(from - days * DAY, from)])
    return { now, before }
  }
  return { readApp, readSite, end }
}

/** One goal's number now and over the same days before (null where it can't be counted). */
async function valueOf(goal, read) {
  if (goal.metric.startsWith("app.")) {
    const counted = await read.readApp(goal.days)
    const field = goal.metric.slice(4)
    return { now: counted.now?.[field] ?? null, before: counted.before?.[field] ?? null }
  }
  return read.readSite(goal.metric, goal.days)
}

/** Every goal with where it stands. Marks the ones that got there for the first time. */
export async function goals(env, at, read = numbers(env, at)) {
  const { results } = await env.VISITS.prepare("SELECT * FROM goals ORDER BY id").all()
  const today = dayOf(at)
  const answer = await Promise.all(
    results.map(async (goal) => {
      let value = { now: null, before: null }
      let error = null
      try {
        value = await valueOf(goal, read)
      } catch (failed) {
        error = String(failed?.message ?? failed) === "no-counter" ? "no-counter" : "failed"
      }
      let reached = goal.reached
      if (reached === null && value.now !== null && value.now >= goal.target) {
        reached = at
        await env.VISITS.prepare("UPDATE goals SET reached = ? WHERE id = ? AND reached IS NULL").bind(at, goal.id).run()
      }
      const left = goal.deadline === null ? null : Date.parse(`${goal.deadline}T00:00:00Z`) / 1000 / DAY - today
      return { ...goal, reached, value: value.now, before: value.before, left, error }
    }),
  )
  return answer
}

export async function makeGoal(env, goal, at) {
  const { n } = await env.VISITS.prepare("SELECT COUNT(*) AS n FROM goals").first()
  if (n >= MAX_GOALS) return null
  const row = await env.VISITS.prepare("INSERT INTO goals (name, metric, days, target, deadline, created) VALUES (?, ?, ?, ?, ?, ?) RETURNING id")
    .bind(goal.name, goal.metric, goal.days, goal.target, goal.deadline, at)
    .first()
  return row.id
}

/** Changes a goal. A new number, range or target starts it over: it hasn't reached the new one yet. */
export async function changeGoal(env, id, goal) {
  const result = await env.VISITS.prepare(
    `UPDATE goals SET name = ?1, deadline = ?5,
     reached = CASE WHEN metric = ?2 AND days IS ?3 AND target = ?4 THEN reached ELSE NULL END,
     metric = ?2, days = ?3, target = ?4 WHERE id = ?6`,
  )
    .bind(goal.name, goal.metric, goal.days, goal.target, goal.deadline, id)
    .run()
  return result.meta.changes > 0
}

export async function deleteGoal(env, id) {
  const result = await env.VISITS.prepare("DELETE FROM goals WHERE id = ?").bind(id).run()
  return result.meta.changes > 0
}

/**
 * Home: the goals, what's on right now, and the last 7 days against the 7 before, for the app and
 * the site. Whatever can't be counted is null, with the reason in `errors`.
 */
export async function home(env, at) {
  const read = numbers(env, at)
  const errors = {}
  const [goalList, app, site] = await Promise.all([
    goals(env, at, read).catch(() => ((errors.goals = "failed"), [])),
    read.readApp(7).catch((failed) => ((errors.app = String(failed?.message) === "no-counter" ? "no-counter" : "failed"), null)),
    (async () => {
      const from = read.end - 7 * DAY
      const summary = (a, b) =>
        env.VISITS.prepare(
          `SELECT COUNT(DISTINCT visitor) AS visitors, COUNT(DISTINCT visit) AS visits, COALESCE(SUM(name IS NULL), 0) AS views,
           COALESCE(SUM(name = 'download'), 0) AS downloads FROM hits WHERE at >= ? AND at < ?`,
        ).bind(a, b)
      const [now, before, here] = await env.VISITS.batch([
        summary(from, read.end),
        summary(from - 7 * DAY, from),
        env.VISITS.prepare("SELECT COUNT(DISTINCT visitor) AS n FROM hits WHERE at >= ?").bind(at - 30 * 60),
      ])
      return { now: now.results[0], before: before.results[0], here: here.results[0].n }
    })().catch(() => ((errors.site = "failed"), null)),
  ])
  return {
    at,
    goals: goalList,
    app: app && { live: app.live, most: app.most, now: app.now, before: app.before },
    site,
    errors,
  }
}

/** What each goal can count, for the panel's form. */
export const metricList = () => Object.entries(METRICS).map(([id, m]) => ({ id, ...m, most: m.most ?? null }))
