/**
 * Oreyard's releases, read from GitHub when a page is built. GitHub allows only 60 questions an
 * hour without a token, so answers are kept for an hour, and when GitHub says no the pages use the
 * copy saved in releases.json (`npm run releases` refreshes it). A build never fails and never
 * shows an empty list.
 */

import saved from "./releases.json"

export type Asset = { name: string; url: string; size: number }
export type Release = { version: string; date: string; url: string; assets: Asset[]; notes?: string }

type Repo = "oreyard/oreyard" | "oreyard/oreyard-core"

const SAVED = saved as Record<Repo, Release[]>

/** Asks GitHub, with the build's token if it has one (CI does), keeping the answer an hour. */
async function ask<T>(path: string): Promise<T | null> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" }
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  try {
    const response = await fetch(`https://api.github.com/repos/${path}`, { headers, next: { revalidate: 3600 } })
    return response.ok ? ((await response.json()) as T) : null
  } catch {
    return null
  }
}

type GitHubRelease = {
  tag_name: string
  published_at: string
  html_url: string
  body?: string | null
  draft?: boolean
  assets: { name: string; browser_download_url: string; size: number }[]
}

function fromGitHub(release: GitHubRelease): Release {
  return {
    version: release.tag_name.replace(/^v/, ""),
    date: release.published_at.slice(0, 10),
    url: release.html_url,
    notes: release.body ?? undefined,
    assets: release.assets.map((asset) => ({
      name: asset.name,
      url: asset.browser_download_url,
      size: asset.size,
    })),
  }
}

async function latest(repo: Repo): Promise<Release> {
  const release = await ask<GitHubRelease>(`${repo}/releases/latest`)
  return release ? fromGitHub(release) : SAVED[repo][0]
}

export async function releases() {
  const [app, core] = await Promise.all([latest("oreyard/oreyard"), latest("oreyard/oreyard-core")])
  return { app, core }
}

/** Every release of a repository, newest first, with its notes. */
export async function history(repo: Repo): Promise<Release[]> {
  const all = await ask<GitHubRelease[]>(`${repo}/releases?per_page=100`)
  return all ? all.filter((release) => !release.draft).map(fromGitHub) : SAVED[repo]
}

/** The file whose name ends like this, if the release has one. */
export function asset(release: Release, ending: string) {
  return release.assets.find((asset) => asset.name.endsWith(ending))
}

/** "12 Dec 2026" */
export function day(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
}

/** "20 MB" */
export function megabytes(bytes: number) {
  return `${Math.max(1, Math.round(bytes / 1_000_000))} MB`
}
