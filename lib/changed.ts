import { execFileSync } from "node:child_process"

const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim()

/** Whether git has the whole history here. A shallow copy (one commit) can't say when a file changed. */
const whole = (() => {
  try {
    return git("rev-parse", "--is-shallow-repository") === "false"
  } catch {
    return false
  }
})()

/**
 * When these files or folders last changed in git, or nothing when git can't tell. Search engines
 * trust a sitemap's dates only when they're real, so no date is better than the build's.
 */
export function changed(...paths: string[]): string | undefined {
  if (!whole) return undefined
  try {
    return git("log", "-1", "--format=%cI", "--", ...paths) || undefined
  } catch {
    return undefined
  }
}

/** The latest of some dates, skipping the ones nobody knows. */
export function latest(...dates: (string | undefined)[]): string | undefined {
  const known = dates.filter((d): d is string => !!d)
  if (!known.length) return undefined
  return known.reduce((a, b) => (new Date(b) > new Date(a) ? b : a))
}
