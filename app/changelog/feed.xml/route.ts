import { history } from "@/lib/release"
import { site } from "@/lib/site"

export const dynamic = "force-static"

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** Oreyard's releases as an RSS feed, read live from GitHub when the site is built. */
export async function GET() {
  const all = await history("oreyard/oreyard")
  const items = all.map((release) => {
    const notes = (release.notes ?? "").split(/^## Install\b/m)[0].trim() || "Small fixes."
    return [
      "    <item>",
      `      <title>Oreyard ${escape(release.version)}</title>`,
      `      <link>${site.url}/changelog#v${escape(release.version)}</link>`,
      `      <guid isPermaLink="false">oreyard-${escape(release.version)}</guid>`,
      `      <pubDate>${new Date(`${release.date}T12:00:00Z`).toUTCString()}</pubDate>`,
      `      <description>${escape(notes)}</description>`,
      "    </item>",
    ].join("\n")
  })
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    "    <title>Oreyard releases</title>",
    `    <link>${site.url}/changelog</link>`,
    `    <atom:link href="${site.url}/changelog/feed.xml" rel="self" type="application/rss+xml" />`,
    "    <description>New versions of Oreyard, the free Minecraft server app for your PC.</description>",
    "    <language>en</language>",
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ]
  return new Response(xml.join("\n"), { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } })
}
