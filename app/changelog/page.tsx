import type { Metadata } from "next"
import { Fragment } from "react"

import Markdown from "react-markdown"

import { JsonLd } from "@/components/site/json-ld"
import { PageHeader, Prose } from "@/components/site/page-header"
import { day, diffUrl, history, unreleased, type Unreleased } from "@/lib/release"
import { breadcrumbs, graph, pageMeta } from "@/lib/seo"
import { site } from "@/lib/site"

export const metadata: Metadata = pageMeta({
  title: "Changelog: what's new in each version",
  description: "Every version of Oreyard, the free Minecraft server app for your PC, newest first: new features, fixes and the date each one came out.",
  path: "/changelog",
  image: "changelog",
})

/** Release notes end with the same install steps every time: the Download page has those. */
function changes(notes = "") {
  return notes.split(/^## Install\b/m)[0].trim()
}

const REPO = "oreyard/oreyard"

/** Small links under a version, like GitHub's: its release page, and every change in it. */
function Links({ links }: { links: [string, string | undefined][] }) {
  return (
    <p className="mt-3 flex gap-4 text-[13px]">
      {links.map(
        ([label, href]) =>
          href && (
            <a key={label} href={href} target="_blank" rel="noreferrer" className="text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline">
              {label}
            </a>
          ),
      )}
    </p>
  )
}

const NOTES =
  "max-w-2xl [&_h3]:mt-8 [&>h3:first-child]:mt-0 [&_h3]:font-pixel [&_h3]:text-[13px] [&_h3]:font-normal [&_h3]:tracking-[0.14em] [&_h3]:text-primary [&_h3]:uppercase"

/** What's merged and waiting for the next version, read from GitHub when the site is built. */
function Coming({ coming, after }: { coming: Unreleased; after: string }) {
  const groups: [string, string[]][] = [
    ["Added", coming.added],
    ["Fixed", coming.fixed],
    ["Changed", coming.changed],
  ]
  const any = groups.some(([, lines]) => lines.length > 0)
  return (
    <li id="unreleased" className="relative grid scroll-mt-24 gap-6 py-14 md:grid-cols-[14rem_1fr] md:gap-16">
      <div className="md:sticky md:top-24 md:self-start">
        <a href="#unreleased" className="font-pixel text-[30px] leading-none tracking-[-0.01em] text-foreground/70">
          Unreleased
        </a>
        <p className="mt-3 text-[13px] text-muted-foreground">Coming in the next version</p>
        <Links links={[["Diff", coming.diff]]} />
      </div>
      <Prose className={NOTES}>
        {any ? (
          groups.map(
            ([title, lines]) =>
              lines.length > 0 && (
                <Fragment key={title}>
                  <h3>{title}</h3>
                  <ul>
                    {lines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </Fragment>
              ),
          )
        ) : (
          <p>Nothing new since {after} yet.</p>
        )}
      </Prose>
    </li>
  )
}

export default async function ChangelogPage() {
  const all = await history(REPO)
  const coming = await unreleased(REPO, all[0]?.tag ?? "")
  return (
    <main>
      <JsonLd
        data={graph(breadcrumbs([["Changelog", "/changelog"]]))}
      />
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
          {coming && <Coming coming={coming} after={all[0].version} />}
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
                <Links
                  links={[
                    ["Release", release.url],
                    ["Diff", diffUrl(REPO, release.tag, all[index + 1]?.tag)],
                  ]}
                />
              </div>
              <Prose className={NOTES}>
                <Markdown>{changes(release.notes) || "Small fixes."}</Markdown>
              </Prose>
            </li>
          ))}
        </ol>
      </div>
    </main>
  )
}
