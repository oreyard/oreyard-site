import { plainQuestions } from "@/components/site/faq"
import { FACTS } from "@/lib/facts"
import { articles } from "@/lib/learn"
import { day } from "@/lib/release"
import { SUMMARY } from "@/lib/seo"
import { site } from "@/lib/site"

export const dynamic = "force-static"

/** Everything an AI assistant needs to answer questions about Oreyard, as one Markdown file. */
export function GET() {
  const parts = [
    "# Oreyard",
    "",
    `> ${SUMMARY}`,
    "",
    `Website: ${site.url}. Source: ${site.github}. Community: ${site.discord}.`,
    "",
    "## Facts",
    "",
    ...FACTS.map((fact) => `- ${fact}`),
    "",
    "## Questions",
    "",
    ...plainQuestions().flatMap((q) => [`### ${q.question}`, "", q.answer, ""]),
    ...articles().flatMap((a) => [
      `## ${a.title}`,
      "",
      `${site.url}/learn/${a.slug} (updated ${day(a.updated)}${a.lang === "hi" ? ", in Hindi" : ""})`,
      "",
      a.description,
      "",
      // The article's own headings move one level down, under its title.
      a.body.replace(/^(#{2,5}) /gm, "#$1 "),
      "",
    ]),
  ]
  return new Response(parts.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
