// What /admin/api/goals, /admin/api/home, /admin/api/website/funnels and /retention answer
// (worker/goals.js, worker/funnels.js, worker/website.js), and how the panel saves goals and funnels.

import type { Summary as AppSummary } from "@/lib/admin/app"

export type Metric = { id: string; name: string; group: "App" | "Website"; most: number | null }

export type Goal = {
  id: number
  name: string
  metric: string
  /** Counted over the last this many days; null: everything so far. */
  days: number | null
  target: number
  /** YYYY-MM-DD, India's; null: no date. */
  deadline: string | null
  created: number
  /** When it first got there. */
  reached: number | null
  value: number | null
  /** The same number of days just before. */
  before: number | null
  /** Days until the deadline: 0 is its last day, below 0 has passed. */
  left: number | null
  error: string | null
}
export type GoalDraft = Pick<Goal, "name" | "metric" | "days" | "target" | "deadline">

export type FunnelStep = { type: "page" | "event"; value: string }
export type Funnel = { id: number; name: string; steps: FunnelStep[]; counts: number[] }
export type FunnelDraft = { name: string; steps: FunnelStep[] }

export type CameBack = { after: number[]; days: { at: number; size: number; back: Record<string, number | null> }[] }

type SiteWeek = { visitors: number; visits: number; views: number; downloads: number }
export type Home = {
  at: number
  goals: Goal[]
  app: { live: { pcs: number; servers: number; players: number; lagging: number }; most: Record<string, number>; now: AppSummary; before: AppSummary | null } | null
  site: { now: SiteWeek; before: SiteWeek; here: number } | null
  errors: Partial<Record<"goals" | "app" | "site", string>>
}

/** "in the last 7 days", "so far". */
export const over = (days: number | null) => (days === null ? "so far" : days === 1 ? "today" : `in the last ${days} days`)

const longDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" })
/** 31 Jan 2027, from 2027-01-31. */
export const dayWords = (day: string) => longDay.format(new Date(`${day}T00:00:00`))

/**
 * Makes, changes or deletes a goal or funnel. The answer's error word, or null when it worked.
 * The browser sends the panel's own origin, which the Worker checks.
 */
export async function save(method: "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<string | null> {
  try {
    const answer = await fetch(path, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (answer.ok) return null
    const said = await answer.json().catch(() => null)
    return typeof said?.error === "string" ? said.error : `http-${answer.status}`
  } catch {
    return "offline"
  }
}

/** Why saving didn't work, in words. */
export function saveFailure(error: string) {
  const words: Record<string, string> = {
    "bad-name": "Give it a name (80 letters at most).",
    "bad-metric": "Pick what to count.",
    "bad-days": "That many days can't be counted for this number.",
    "bad-target": "The target must be a whole number above 0.",
    "bad-deadline": "That date isn't a real day.",
    "bad-steps": "A funnel needs 2 to 8 steps: pages start with /, events are their name.",
    "too-many": "There are too many already.",
    "not-found": "It's gone already.",
    offline: "No connection to the Worker.",
  }
  return words[error] ?? `The Worker said “${error}”.`
}
