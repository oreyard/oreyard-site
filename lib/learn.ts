/**
 * The Learn articles: Markdown files in content/learn, read when the site is built. Each starts
 * with a few `key: value` lines between `---` (title, description, short, keywords, updated, lang).
 * The questions at the end ("## Questions", or "## सवाल" in Hindi) also become FAQ structured data.
 */

import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"

export type Article = {
  slug: string
  title: string
  description: string
  short: string
  keywords: string[]
  updated: string
  lang: string
  body: string
  questions: { question: string; answer: string }[]
  headings: { id: string; text: string }[]
  minutes: number
}

const DIR = path.join(process.cwd(), "content/learn")

/** How the Learn page groups them, in this order. Anything not listed goes in the last group. */
export const GROUPS: { title: string; slugs: string[] }[] = [
  { title: "Start a server", slugs: ["how-to-make-a-minecraft-server", "singleplayer-world-to-multiplayer", "how-much-ram-for-a-minecraft-server"] },
  {
    title: "Play with friends",
    slugs: ["play-minecraft-java-with-friends", "minecraft-server-without-port-forwarding", "friend-cant-join-minecraft-server"],
  },
  { title: "Keep it safe", slugs: ["is-it-safe-to-host-a-minecraft-server", "minecraft-server-backups"] },
  {
    title: "Compare",
    slugs: [
      "free-minecraft-server-hosting",
      "aternos-alternative",
      "minecraft-realms-alternative",
      "minehut-alternative",
      "hamachi-alternative-for-minecraft",
      "minecraft-server-manager",
    ],
  },
  { title: "हिंदी में", slugs: ["minecraft-server-kaise-banaye"] },
]

/** The comparison guides (the "Compare" group), for links on every page. */
export function comparisons() {
  const slugs = GROUPS.find((g) => g.title === "Compare")?.slugs ?? []
  return articles().filter((a) => slugs.includes(a.slug))
}

/** A heading's anchor: lower case, words joined by "-". Keeps letters of any language. */
export function anchor(text: string) {
  return text
    .toLowerCase()
    .replace(/[`*_[\]()?!.,:;"'“”‘’]/g, "")
    .trim()
    .replace(/\s+/g, "-")
}

/** Markdown to plain text, for structured data and llms.txt. */
export function plain(markdown: string) {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

function parse(slug: string, file: string): Article {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(file)
  if (!match) throw new Error(`content/learn/${slug}.md: no front matter`)
  const meta: Record<string, string> = {}
  for (const line of match[1].split("\n")) {
    const at = line.indexOf(":")
    if (at > 0) meta[line.slice(0, at).trim()] = line.slice(at + 1).trim()
  }
  for (const key of ["title", "description", "updated"]) {
    if (!meta[key]) throw new Error(`content/learn/${slug}.md: no ${key}`)
  }
  const body = match[2].trim()

  const headings = [...body.matchAll(/^## (.+)$/gm)].map((m) => ({ id: anchor(m[1]), text: plain(m[1]) }))

  const questions: Article["questions"] = []
  const faq = /^## (?:Questions|सवाल)\s*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(body)
  if (faq) {
    for (const part of faq[1].split(/^### /m).slice(1)) {
      const [question, ...answer] = part.split("\n")
      const text = plain(answer.join("\n"))
      if (text) questions.push({ question: plain(question), answer: text })
    }
  }

  const words = body.split(/\s+/).length
  return {
    slug,
    title: meta.title,
    description: meta.description,
    short: meta.short || meta.title,
    keywords: (meta.keywords || "").split(",").map((k) => k.trim()).filter(Boolean),
    updated: meta.updated,
    lang: meta.lang || "en",
    body,
    questions,
    headings,
    minutes: Math.max(1, Math.round(words / 220)),
  }
}

let cache: Article[] | null = null

/** Every article, in the Learn page's order. */
export function articles(): Article[] {
  if (cache) return cache
  let files: string[] = []
  try {
    files = readdirSync(DIR).filter((name) => name.endsWith(".md"))
  } catch {
    files = []
  }
  const all = files.map((name) => parse(name.slice(0, -3), readFileSync(path.join(DIR, name), "utf8")))
  const order = GROUPS.flatMap((group) => group.slugs)
  const rank = (slug: string) => (order.includes(slug) ? order.indexOf(slug) : order.length)
  cache = all.sort((a, b) => rank(a.slug) - rank(b.slug))
  return cache
}

export function article(slug: string) {
  return articles().find((a) => a.slug === slug)
}

/** A few other articles to read next: the same group first, then the rest. */
export function related(slug: string, count = 3) {
  const group = GROUPS.find((g) => g.slugs.includes(slug))?.slugs ?? []
  const others = articles().filter((a) => a.slug !== slug && a.lang === "en")
  const near = others.filter((a) => group.includes(a.slug))
  return [...near, ...others.filter((a) => !group.includes(a.slug))].slice(0, count)
}
