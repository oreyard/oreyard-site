// The admin panel's alert pages, the Worker side: listing, making, changing and deleting rules and
// destinations, the history, the live preview and "Send a test now" (routes in worker/admin.js).
// Topics never leave the Worker whole: the panel only sees them masked.

import { parsed, preview, settingsOf, testDestination, testRule } from "./alerts.js"
import { FILL_INS, WATCH, WHEN, WINDOWS, masked, readDestination } from "./rules.js"

const MOST_RULES = 50
const MOST_DESTINATIONS = 10
const PAGE = 50

/** A destination as the panel sees it. */
const shownDestination = (row) => ({ id: row.id, name: row.name, server: row.server, topic: masked(row.topic), created: row.created })

/** A rule as the panel sees it: everything but what the check remembers, except when and whether it failed. */
function shownRule(row) {
  const rule = parsed(row)
  return {
    id: rule.id,
    name: rule.name,
    enabled: rule.enabled,
    watch: rule.watch,
    send: rule.send,
    message: rule.message,
    destinations: rule.destinations,
    limits: rule.limits,
    snoozed: rule.snoozed,
    created: rule.created,
    checked: rule.state.checked ?? null,
    error: rule.state.error ?? null,
  }
}

const shownSent = (row) => ({ ...row, numbers: row.numbers ? JSON.parse(row.numbers) : null, test: Boolean(row.test), payload: undefined })

/** Everything the alerts page shows, plus what a rule can be made of. */
export async function listAlerts(env) {
  const db = env.VISITS
  const [rules, destinations, sent, last, news] = await db.batch([
    db.prepare("SELECT * FROM rules ORDER BY id"),
    db.prepare("SELECT * FROM destinations ORDER BY id"),
    db.prepare(`SELECT * FROM sent ORDER BY id DESC LIMIT ${PAGE}`),
    db.prepare("SELECT rule, MAX(at) AS at FROM sent WHERE status IN ('sent', 'grouped') AND test = 0 GROUP BY rule"),
    db.prepare("SELECT at, kind, repo, title, branch, url FROM outside ORDER BY at DESC LIMIT 1"),
  ])
  const lastSent = new Map(last.results.map((row) => [row.rule, row.at]))
  return {
    rules: rules.results.map((row) => ({ ...shownRule(row), sent: lastSent.get(row.id) ?? null })),
    destinations: destinations.results.map(shownDestination),
    sent: sent.results.map(shownSent),
    token: Boolean(env.NTFY_TOKEN),
    settings: await settingsOf(db),
    hook: { set: Boolean(env.HOOK_SECRET), last: news.results[0] ?? null },
    watch: Object.entries(WATCH).map(([id, m]) => ({ id, ...m })),
    windows: Object.entries(WINDOWS).map(([id, w]) => ({ id, name: w.name })),
    when: WHEN,
    fillIns: FILL_INS,
  }
}

/** Older history, 50 at a time, before the message with id `before`. */
export async function history(env, before) {
  const { results } = await env.VISITS.prepare(`SELECT * FROM sent WHERE id < ? ORDER BY id DESC LIMIT ${PAGE}`).bind(before).all()
  return { sent: results.map(shownSent), more: results.length === PAGE }
}

/** Makes a rule; null when there are already as many as allowed. */
export async function makeRule(env, rule, at) {
  const db = env.VISITS
  const { n } = await db.prepare("SELECT COUNT(*) AS n FROM rules").first()
  if (n >= MOST_RULES) return null
  const row = await db
    .prepare("INSERT INTO rules (name, enabled, watch, send, message, destinations, limits, state, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id")
    .bind(rule.name, rule.enabled ? 1 : 0, JSON.stringify(rule.watch), JSON.stringify(rule.send), JSON.stringify(rule.message), JSON.stringify(rule.destinations), JSON.stringify(rule.limits), JSON.stringify({ since: at }), at)
    .first()
  return row.id
}

/**
 * Changes a rule. A new "what to watch" or "when to send", or turning it back on, starts it afresh:
 * a goal it had reached can be reached again, and nothing from while it was off is sent.
 */
export async function changeRule(env, id, rule, at) {
  const watch = JSON.stringify(rule.watch)
  const send = JSON.stringify(rule.send)
  const { meta } = await env.VISITS.prepare(
    `UPDATE rules SET name = ?1, watch = ?2, send = ?3, message = ?4, destinations = ?5, limits = ?9,
     state = CASE WHEN watch = ?2 AND send = ?3 AND (enabled = 1 OR ?6 = 0) THEN state ELSE ?7 END, enabled = ?6 WHERE id = ?8`,
  )
    .bind(rule.name, watch, send, JSON.stringify(rule.message), JSON.stringify(rule.destinations), rule.enabled ? 1 : 0, JSON.stringify({ since: at }), id, JSON.stringify(rule.limits))
    .run()
  return meta.changes > 0
}

export async function deleteRule(env, id) {
  const { meta } = await env.VISITS.prepare("DELETE FROM rules WHERE id = ?").bind(id).run()
  return meta.changes > 0
}

/** The panel sends a destination's topic only when it's new or changed; otherwise the kept one stays. */
export function readDestinationChange(body, kept) {
  const topic = typeof body?.topic === "string" && body.topic.trim() ? body.topic : kept?.topic
  return readDestination({ ...body, topic })
}

export async function makeDestination(env, destination, at) {
  const db = env.VISITS
  const { n } = await db.prepare("SELECT COUNT(*) AS n FROM destinations").first()
  if (n >= MOST_DESTINATIONS) return null
  const row = await db
    .prepare("INSERT INTO destinations (name, server, topic, created) VALUES (?, ?, ?, ?) RETURNING id")
    .bind(destination.name, destination.server, destination.topic, at)
    .first()
  return row.id
}

export const findDestination = (env, id) => env.VISITS.prepare("SELECT * FROM destinations WHERE id = ?").bind(id).first()

export async function changeDestination(env, id, destination) {
  const { meta } = await env.VISITS.prepare("UPDATE destinations SET name = ?, server = ?, topic = ? WHERE id = ?")
    .bind(destination.name, destination.server, destination.topic, id)
    .run()
  return meta.changes > 0
}

export async function deleteDestination(env, id) {
  const { meta } = await env.VISITS.prepare("DELETE FROM destinations WHERE id = ?").bind(id).run()
  return meta.changes > 0
}

/** Saves the settings for every rule; a pause stays as it was. */
export async function saveSettings(env, settings) {
  const { paused } = await settingsOf(env.VISITS)
  await env.VISITS.prepare("INSERT INTO alert_settings (id, value) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET value = excluded.value")
    .bind(JSON.stringify({ ...settings, paused }))
    .run()
}

/** Pauses everything (until a time, or until resumed: true), or resumes (null). */
export async function pause(env, until) {
  const settings = await settingsOf(env.VISITS)
  await env.VISITS.prepare("INSERT INTO alert_settings (id, value) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET value = excluded.value")
    .bind(JSON.stringify({ ...settings, paused: until }))
    .run()
}

/** Snoozes a rule until a time, or wakes it (null). What it sees meanwhile is written down, not sent. */
export async function snooze(env, id, until) {
  const { meta } = await env.VISITS.prepare("UPDATE rules SET snoozed = ? WHERE id = ?").bind(until, id).run()
  return meta.changes > 0
}

/** A rule the panel hasn't saved yet, for the preview and the test: as if made now. */
export const draft = (rule, at) => ({ ...rule, id: null, created: at, state: {}, snoozed: null })

export { preview, testDestination, testRule }
