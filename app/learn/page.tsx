import type { Metadata } from "next"
import Link from "next/link"

import { Crumbs } from "@/components/site/crumbs"
import { JsonLd } from "@/components/site/json-ld"
import { PageHeader } from "@/components/site/page-header"
import { articles, GROUPS } from "@/lib/learn"
import { breadcrumbs, graph, pageMeta, url } from "@/lib/seo"

export const metadata: Metadata = pageMeta({
  title: "Learn: Minecraft server guides for you and your friends",
  description:
    "Plain guides to making a Minecraft server, playing Java with friends on different Wi-Fi, fixing joins, backups, RAM, safety and free hosting compared.",
  path: "/learn",
  image: "learn",
  keywords: ["minecraft server guide", "how to make a minecraft server", "play minecraft with friends", "free minecraft server hosting"],
})

export default function Learn() {
  const all = articles()
  const groups = GROUPS.map((g) => ({ ...g, items: g.slugs.map((s) => all.find((a) => a.slug === s)).filter((a) => a !== undefined) }))
  const known = new Set(GROUPS.flatMap((g) => g.slugs))
  const rest = all.filter((a) => !known.has(a.slug))
  if (rest.length) groups.push({ title: "More", slugs: [], items: rest })
  return (
    <main>
      <JsonLd
        data={graph(breadcrumbs([["Learn", "/learn"]]), {
          "@type": "ItemList",
          name: "Minecraft server guides",
          itemListElement: all.map((a, i) => ({ "@type": "ListItem", position: i + 1, url: url(`/learn/${a.slug}`), name: a.title })),
        })}
      />
      <PageHeader eyebrow="LEARN" title="Everything about Minecraft servers, in plain words.">
        <Crumbs items={[["Learn"]]} />
        How to make one, how friends get in from anywhere, what to do when they can&apos;t, and how to keep the world
        safe. Useful even if you never use Oreyard.
      </PageHeader>
      <div className="mx-auto flex max-w-6xl flex-col gap-16 px-5 pb-28 sm:px-8">
        {groups
          .filter((g) => g.items.length)
          .map((g) => (
            <section key={g.title} aria-labelledby={g.title}>
              <h2 id={g.title} className="mb-6 text-[24px] font-semibold tracking-[-0.03em]">
                {g.title}
              </h2>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {g.items.map((a) => (
                  <li key={a.slug} lang={a.lang}>
                    <Link
                      href={`/learn/${a.slug}`}
                      className="group flex h-full flex-col rounded-2xl bg-white/[0.02] p-6 ring-1 ring-white/10 transition hover:bg-white/[0.05] hover:ring-white/20"
                    >
                      <span className="text-[18px] leading-snug font-semibold tracking-[-0.02em]">{a.title}</span>
                      <span className="mt-3 flex-1 text-[14px] leading-relaxed text-muted-foreground">{a.description}</span>
                      <span className="mt-5 font-mono text-[12px] text-foreground/45">
                        {a.minutes} min read <span className="text-primary transition-transform group-hover:translate-x-0.5">→</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </main>
  )
}
