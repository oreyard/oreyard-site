import type { Metadata } from "next"
import Markdown from "react-markdown"

import { PageHeader, Prose } from "@/components/site/page-header"
import { day, history } from "@/lib/release"
import { site } from "@/lib/site"

export const metadata: Metadata = {
  title: "Changelog",
  description: "Everything new in each version of Oreyard.",
}

/** Release notes end with the same install steps every time: the Download page has those. */
function changes(notes = "") {
  return notes.split(/^## Install\b/m)[0].trim()
}

export default async function ChangelogPage() {
  const all = await history("oreyard/oreyard")
  return (
    <main>
      <PageHeader eyebrow="CHANGELOG" title="What's new." time="night">
        Every version of Oreyard, newest first.
      </PageHeader>

      <div className="mx-auto max-w-6xl px-5 pb-36 sm:px-8">
        {all.length === 0 && (
          <p className="text-muted-foreground">
            The list couldn&apos;t be loaded. Every version is on{" "}
            <a href={site.releases} className="text-foreground underline underline-offset-4">GitHub</a>.
          </p>
        )}
        <ol className="relative">
          {all.map((release, index) => (
            <li
              key={release.version}
              id={`v${release.version}`}
              className="relative grid scroll-mt-24 gap-6 border-t border-white/[0.07] py-14 md:grid-cols-[14rem_1fr] md:gap-16"
            >
              <div className="md:sticky md:top-24 md:self-start">
                <a href={`#v${release.version}`} className="group inline-flex items-center gap-3">
                  <span className="font-pixel text-[30px] leading-none tracking-[-0.01em] text-foreground">{release.version}</span>
                  {index === 0 && (
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary ring-1 ring-primary/30">
                      Newest
                    </span>
                  )}
                </a>
                <p className="mt-3 text-[13px] text-muted-foreground">{day(release.date)}</p>
                <a href={release.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[13px] text-muted-foreground hover:text-foreground">
                  On GitHub ↗
                </a>
              </div>
              <Prose className="max-w-2xl [&_h3]:mt-8 [&>h3:first-child]:mt-0 [&_h3]:font-pixel [&_h3]:text-[13px] [&_h3]:font-normal [&_h3]:tracking-[0.14em] [&_h3]:text-primary [&_h3]:uppercase">
                <Markdown>{changes(release.notes) || "Small fixes."}</Markdown>
              </Prose>
            </li>
          ))}
        </ol>
      </div>
    </main>
  )
}
