/**
 * Oreyard's releases, always read live from GitHub; nothing is kept in the site. If GitHub can't
 * be asked (it allows 60 questions an hour without a token), there is no version to show, and
 * every link goes to GitHub's own release page instead.
 */

export type Asset = { name: string; url: string; size: number }
export type Release = { version: string; tag: string; date: string; url: string; assets: Asset[]; notes?: string }

type Repo = "oreyard/oreyard" | "oreyard/oreyard-core"

/** When GitHub didn't answer: no version, no files, and a link to GitHub's newest release. */
function unknown(repo: Repo): Release {
  return { version: "", tag: "", date: "", url: `https://github.com/${repo}/releases/latest`, assets: [] }
}

/** Asks GitHub, with the build's token if it has one (CI does: 5,000 questions an hour). */
async function ask<T>(path: string): Promise<T | null> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" }
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  try {
    const response = await fetch(`https://api.github.com/repos/${path}`, { headers })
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
    tag: release.tag_name,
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
  return release ? fromGitHub(release) : unknown(repo)
}

export async function releases() {
  const [app, core] = await Promise.all([latest("oreyard/oreyard"), latest("oreyard/oreyard-core")])
  return { app, core }
}

/** Every release of a repository, newest first, with its notes. */
export async function history(repo: Repo): Promise<Release[]> {
  const all = await ask<GitHubRelease[]>(`${repo}/releases?per_page=100`)
  return all ? all.filter((release) => !release.draft).map(fromGitHub) : []
}

/** GitHub's page of every change from one version to the next; the first version's lists its history. */
export function diffUrl(repo: Repo, tag: string, before?: string) {
  return before ? `https://github.com/${repo}/compare/${before}...${tag}` : `https://github.com/${repo}/commits/${tag}`
}

/** What's merged but not released yet, as the release notes would group it. */
export type Unreleased = { diff: string; added: string[]; fixed: string[]; changed: string[] }

type GitHubCompare = { commits: { sha: string; commit: { message: string }; parents: unknown[] }[] }

/**
 * Oreyard Core's main when it moved into the app's repo, history and all. Its commits came out in
 * the core's own releases, so they aren't news here even though the app's last tag doesn't hold them.
 */
const CORE_MOVED_IN = "ced5028cf07d17a103f466c0666566630f1ffb07"

/**
 * Reads the commits on `main` since the newest release. They are Conventional Commits: `feat` is
 * something added, `fix` something fixed, `refactor` and `perf` something changed. Merges, docs,
 * tests, CI, builds and chores aren't news for someone using the app, so they're left out.
 */
/** Every commit of the core as it moved in (about 130), from its own repo, which stays readable. */
async function coreCommits() {
  const shas = new Set<string>()
  for (let page = 1; page <= 5; page++) {
    const commits = await ask<{ sha: string }[]>(`oreyard/oreyard-core/commits?sha=${CORE_MOVED_IN}&per_page=100&page=${page}`)
    if (!commits) break
    commits.forEach((c) => shas.add(c.sha))
    if (commits.length < 100) break
  }
  return shas
}

export async function unreleased(repo: Repo, since: string): Promise<Unreleased | null> {
  if (!since) return null
  const compare = await ask<GitHubCompare>(`${repo}/compare/${since}...main`)
  if (!compare) return null
  const fromCore = await coreCommits()
  const found: Unreleased = { diff: `https://github.com/${repo}/compare/${since}...main`, added: [], fixed: [], changed: [] }
  for (const { sha, commit, parents } of compare.commits) {
    if (parents.length > 1) continue
    if (fromCore.has(sha)) continue
    const head = /^(\w+)(?:\([^)]*\))?!?:\s*(.+)$/.exec(commit.message.split("\n")[0])
    if (!head) continue
    const [, type, text] = head
    const line = text.charAt(0).toUpperCase() + text.slice(1)
    if (type === "feat") found.added.push(line)
    else if (type === "fix") found.fixed.push(line)
    else if (type === "refactor" || type === "perf") found.changed.push(line)
  }
  return found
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
