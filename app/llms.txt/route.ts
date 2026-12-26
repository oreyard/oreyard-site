import { plainQuestions } from "@/components/site/faq"
import { FACTS } from "@/lib/facts"
import { articles } from "@/lib/learn"
import { SUMMARY } from "@/lib/seo"
import { site } from "@/lib/site"

export const dynamic = "force-static"

/** A short map of the site for AI assistants (see llmstxt.org). The full text is at /llms-full.txt. */
export function GET() {
  const learn = articles().map((a) => `- [${a.title}](${site.url}/learn/${a.slug}): ${a.description}`)
  const text = [
    "# Oreyard",
    "",
    `> ${SUMMARY}`,
    "",
    ...FACTS.map((fact) => `- ${fact}`),
    "",
    "## Main pages",
    "",
    `- [Download](${site.url}/download): Oreyard for Windows and Linux, and the command-line version.`,
    `- [Guide](${site.url}/guide): How to set up a world, add friends, play from anywhere and keep backups.`,
    `- [Questions](${site.url}/faq): ${plainQuestions().length} short answers about cost, friends, versions, mods, plugins and privacy.`,
    `- [Changelog](${site.url}/changelog): Every version, newest first.`,
    `- [Privacy](${site.url}/privacy): What the app and this site send, and what they never send.`,
    "",
    "## Learn",
    "",
    ...learn,
    "",
    "## Source",
    "",
    `- [The app on GitHub](${site.github}): source code, releases and issues.`,
    `- [Oreyard Core on GitHub](${site.core}): the library and the \`oreyard\` command-line tool.`,
    "",
    "## Community",
    "",
    `- [Discord](${site.discord}): the Oreyard community server, for help, ideas and showing your world.`,
    "",
    "## Optional",
    "",
    `- [Full text](${site.url}/llms-full.txt): this file plus every answer and article in full.`,
    "",
  ]
  return new Response(text.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
