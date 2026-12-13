import type { Metadata } from "next"

import { FaqList, plainQuestions } from "@/components/site/faq"
import { JsonLd } from "@/components/site/json-ld"
import { PageHeader } from "@/components/site/page-header"
import { breadcrumbs, faqPage, graph, pageMeta } from "@/lib/seo"
import { site } from "@/lib/site"

export const metadata: Metadata = pageMeta({
  title: "Questions about hosting a Minecraft server for friends",
  description: "Straight answers about Oreyard: is it free, do friends need it, can they join without a bought Minecraft or port forwarding, backups, versions, plugins and privacy.",
  path: "/faq",
  image: "faq",
  keywords: ["minecraft server questions", "host minecraft server for friends", "minecraft server free"],
})

export default function FaqPage() {
  return (
    <main>
      <JsonLd
        data={graph(breadcrumbs([["Questions", "/faq"]]), faqPage(plainQuestions()))}
      />
      <PageHeader eyebrow="FAQ" title="Questions.">
        Something not here? Ask on{" "}
        <a href={site.discord} target="_blank" rel="noreferrer" data-track="faq-page-ask-discord" className="text-foreground underline decoration-foreground/30 underline-offset-4">
          Discord
        </a>{" "}
        or{" "}
        <a href={site.issues} target="_blank" rel="noreferrer" className="text-foreground underline decoration-foreground/30 underline-offset-4">
          GitHub
        </a>
        .
      </PageHeader>
      <div className="mx-auto max-w-3xl px-5 pb-36 sm:px-8">
        <FaqList />
      </div>
    </main>
  )
}
