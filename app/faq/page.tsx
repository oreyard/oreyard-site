import type { Metadata } from "next"

import { FaqList } from "@/components/site/faq"
import { PageHeader } from "@/components/site/page-header"
import { site } from "@/lib/site"

export const metadata: Metadata = {
  title: "Questions",
  description: "Answers about Oreyard: cost, friends joining, versions, backups, privacy and more.",
}

export default function FaqPage() {
  return (
    <main>
      <PageHeader eyebrow="FAQ" title="Questions.">
        Something not here?{" "}
        <a href={site.issues} target="_blank" rel="noreferrer" className="text-foreground underline decoration-foreground/30 underline-offset-4">
          Ask on GitHub
        </a>
        .
      </PageHeader>
      <div className="mx-auto max-w-3xl px-5 pb-36 sm:px-8">
        <FaqList />
      </div>
    </main>
  )
}
