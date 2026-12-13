// Saves every release of the app and of Oreyard Core, with their notes, to lib/releases.json.
// The site falls back to this copy whenever GitHub can't be asked (it allows 60 questions an
// hour without a token). Run it after each release: `npm run releases`.
// A GITHUB_TOKEN in the environment is used if there is one; nothing else is needed.
import { writeFile } from "node:fs/promises"

const REPOS = ["oreyard/oreyard", "oreyard/oreyard-core"]
const headers = { Accept: "application/vnd.github+json" }
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`

const saved = {}
for (const repo of REPOS) {
  const response = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, { headers })
  if (!response.ok) throw new Error(`${repo}: GitHub answered ${response.status}`)
  const all = await response.json()
  saved[repo] = all
    .filter((release) => !release.draft)
    .map((release) => ({
      version: release.tag_name.replace(/^v/, ""),
      date: release.published_at.slice(0, 10),
      url: release.html_url,
      notes: release.body ?? undefined,
      assets: release.assets.map((asset) => ({ name: asset.name, url: asset.browser_download_url, size: asset.size })),
    }))
  console.log(`${repo}: ${saved[repo].length} releases, newest ${saved[repo][0]?.version}`)
}
await writeFile(new URL("../lib/releases.json", import.meta.url), JSON.stringify(saved, null, 2) + "\n")
