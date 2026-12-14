// The admin panel's funnels (table `funnels`, worker/migrations/0003_goals.sql): steps a visit takes
// in order, like "the home page, then a download". Counted per visit from the site's copy of its visits.

import { covered, where } from "./website.js"

const MAX_FUNNELS = 30
const MAX_STEPS = 8

/** A step: a page (ending in * for every page that starts so) or an event. */
function readStep(step) {
  if (!step || typeof step !== "object" || typeof step.value !== "string") return null
  const value = step.value.trim()
  if (step.type === "page" && /^\/[^\s?#]{0,299}$/.test(value) && !value.slice(0, -1).includes("*")) return { type: "page", value }
  if (step.type === "event" && /^[a-z][a-z-]{0,39}$/.test(value)) return { type: "event", value }
  return null
}

/** A funnel as the panel sends it, checked; or the word for what's wrong. */
export function readFunnel(body) {
  if (!body || typeof body !== "object") return "bad-funnel"
  const name = typeof body.name === "string" ? body.name.trim() : ""
  if (!name || name.length > 80) return "bad-name"
  if (!Array.isArray(body.steps) || body.steps.length < 2 || body.steps.length > MAX_STEPS) return "bad-steps"
  const steps = body.steps.map(readStep)
  if (steps.some((step) => step === null)) return "bad-steps"
  return { name, steps }
}

/** SQL that a hit `h` is this step, and what it binds. */
function stepSql(step) {
  if (step.type === "event") return { sql: "h.name = ?", binds: [step.value] }
  if (step.value.endsWith("*")) {
    const start = step.value.slice(0, -1).replace(/[\\%_]/g, (c) => `\\${c}`)
    return { sql: "h.name IS NULL AND h.path LIKE ? ESCAPE '\\'", binds: [`${start}%`] }
  }
  return { sql: "h.name IS NULL AND h.path = ?", binds: [step.value] }
}

/**
 * How many visits in the range took each step, each after the one before, in the same visit. The
 * filters apply to every step's hits. A hit's place in time is `k` (its second, then the order it was
 * saved in), so one hit is never two steps.
 */
function counting(db, question, steps, from, to) {
  const range = where(question, from, to)
  const parts = [`m AS (SELECT visit, at * 4294967296 + rowid AS k, name, path FROM hits WHERE ${range.sql})`]
  const binds = [...range.binds]
  steps.forEach((step, i) => {
    const s = stepSql(step)
    const after = i === 0 ? "" : `JOIN s${i - 1} p ON p.visit = h.visit AND h.k > p.k`
    parts.push(`s${i} AS (SELECT h.visit AS visit, MIN(h.k) AS k FROM m h ${after} WHERE ${s.sql} GROUP BY h.visit)`)
    binds.push(...s.binds)
  })
  const counts = steps.map((_, i) => `(SELECT COUNT(*) FROM s${i}) AS n${i}`).join(", ")
  return db.prepare(`WITH ${parts.join(", ")} SELECT ${counts}`).bind(...binds)
}

/** Every funnel, with its counts for the range and filters. */
export async function funnels(db, question) {
  const { from, to } = await covered(db, question)
  const { results } = await db.prepare("SELECT id, name, steps FROM funnels ORDER BY id").all()
  const list = results.map((f) => ({ id: f.id, name: f.name, steps: JSON.parse(f.steps) }))
  if (!list.length) return { funnels: [] }
  const counted = await db.batch(list.map((f) => counting(db, question, f.steps, from, to)))
  return {
    funnels: list.map((f, i) => {
      const row = counted[i].results[0]
      return { ...f, counts: f.steps.map((_, j) => row[`n${j}`] ?? 0) }
    }),
  }
}

export async function makeFunnel(db, funnel, at) {
  const { n } = await db.prepare("SELECT COUNT(*) AS n FROM funnels").first()
  if (n >= MAX_FUNNELS) return null
  const row = await db.prepare("INSERT INTO funnels (name, steps, created) VALUES (?, ?, ?) RETURNING id").bind(funnel.name, JSON.stringify(funnel.steps), at).first()
  return row.id
}

export async function changeFunnel(db, id, funnel) {
  const result = await db.prepare("UPDATE funnels SET name = ?, steps = ? WHERE id = ?").bind(funnel.name, JSON.stringify(funnel.steps), id).run()
  return result.meta.changes > 0
}

export async function deleteFunnel(db, id) {
  const result = await db.prepare("DELETE FROM funnels WHERE id = ?").bind(id).run()
  return result.meta.changes > 0
}
