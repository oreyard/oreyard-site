/**
 * The newest release of the app and of the command line, read from GitHub when the site is
 * built. If GitHub can't be reached, the last known release is used, so a build never fails.
 */

export type Asset = { name: string; url: string; size: number }
export type Release = { version: string; date: string; url: string; assets: Asset[]; notes?: string }

const KNOWN: Record<"app" | "core", Release> = {
  app: {
    version: "0.1.6",
    date: "2026-12-12",
    url: "https://github.com/oreyard/oreyard/releases/tag/v0.1.6",
    assets: [
      { name: "Oreyard-0.1.6-Setup.exe", url: "https://github.com/oreyard/oreyard/releases/download/v0.1.6/Oreyard-0.1.6-Setup.exe", size: 10291871 },
      { name: "Oreyard-0.1.6-x86_64.AppImage", url: "https://github.com/oreyard/oreyard/releases/download/v0.1.6/Oreyard-0.1.6-x86_64.AppImage", size: 20347384 },
    ],
  },
  core: {
    version: "0.1.6",
    date: "2026-12-12",
    url: "https://github.com/oreyard/oreyard-core/releases/tag/v0.1.6",
    assets: [
      { name: "oreyard-v0.1.6-linux-x86_64.tar.gz", url: "https://github.com/oreyard/oreyard-core/releases/download/v0.1.6/oreyard-v0.1.6-linux-x86_64.tar.gz", size: 3_000_000 },
      { name: "oreyard-v0.1.6-windows-x86_64.zip", url: "https://github.com/oreyard/oreyard-core/releases/download/v0.1.6/oreyard-v0.1.6-windows-x86_64.zip", size: 3_000_000 },
    ],
  },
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

async function latest(repo: string, fallback: Release): Promise<Release> {
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
    })
    if (!response.ok) return fallback
    return fromGitHub((await response.json()) as GitHubRelease)
  } catch {
    return fallback
  }
}

export async function releases() {
  const [app, core] = await Promise.all([
    latest("oreyard/oreyard", KNOWN.app),
    latest("oreyard/oreyard-core", KNOWN.core),
  ])
  return { app, core }
}

/**
 * Every release of a repository, newest first, with its notes. Empty if GitHub can't be reached:
 * the pages then point to GitHub instead.
 */
export async function history(repo: "oreyard/oreyard" | "oreyard/oreyard-core"): Promise<Release[]> {
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, {
      headers: { Accept: "application/vnd.github+json" },
    })
    if (!response.ok) return []
    const all = (await response.json()) as GitHubRelease[]
    return all.filter((release) => !release.draft).map(fromGitHub)
  } catch {
    return []
  }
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
