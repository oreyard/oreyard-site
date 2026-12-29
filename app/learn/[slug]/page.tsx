import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { ArticleBody } from "@/components/site/article-body"
import { Crumbs } from "@/components/site/crumbs"
import { JsonLd } from "@/components/site/json-ld"
import { PageHeader } from "@/components/site/page-header"
import { article as find, articles, related } from "@/lib/learn"
import { day } from "@/lib/release"
import { article, breadcrumbs, faqPage, graph, pageMeta } from "@/lib/seo"

export const dynamicParams = false

export function generateStaticParams() {
  return articles().map((a) => ({ slug: a.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = find((await params).slug)
  if (!a) return {}
  return pageMeta({
    title: a.title,
    description: a.description,
    path: `/learn/${a.slug}`,
    image: `learn-${a.slug}`,
    type: "article",
    published: a.updated,
    modified: a.updated,
    keywords: a.keywords,
    lang: a.lang,
  })
}

export default async function LearnArticle({ params }: { params: Promise<{ slug: string }> }) {
  const a = find((await params).slug)
  if (!a) notFound()
  const hindi = a.lang === "hi"
  const path = `/learn/${a.slug}`
  const next = related(a.slug)
  return (
    <main lang={a.lang}>
      <JsonLd
        data={graph(
          breadcrumbs([
            ["Learn", "/learn"],
            [a.short, path],
          ]),
          article({ title: a.title, description: a.description, path, image: `learn-${a.slug}`, published: a.updated, modified: a.updated, lang: a.lang }),
          ...(a.questions.length ? [faqPage(a.questions)] : []),
        )}
      />
      <PageHeader eyebrow={hindi ? "सीखें" : "LEARN"} title={a.title}>
        <Crumbs items={[["Learn", "/learn"], [a.short]]} />
        <p>{a.description}</p>
        <p className="mt-4 font-mono text-[12px] text-foreground/45">
          {hindi ? `अपडेट: ${day(a.updated)} · ${a.minutes} मिनट` : `Updated ${day(a.updated)} · ${a.minutes} min read`}
        </p>
      </PageHeader>

      <div className="mx-auto grid max-w-6xl gap-14 px-5 pb-24 sm:px-8 lg:grid-cols-[13rem_1fr] lg:gap-20">
        <aside className="hidden lg:block">
          <nav aria-label={hindi ? "इस पेज पर" : "On this page"} className="sticky top-28">
            <p className="mb-4 font-pixel text-[11px] tracking-[0.16em] text-foreground/45">{hindi ? "इस पेज पर" : "ON THIS PAGE"}</p>
            <ol className="flex flex-col gap-2.5 text-[13.5px]">
              {a.headings.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} className="text-muted-foreground transition-colors hover:text-foreground">
                    {h.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <article className="max-w-2xl min-w-0">
          <ArticleBody markdown={a.body} />

          <section aria-label="Get Oreyard" className="mt-16 rounded-2xl bg-white/[0.03] p-6 ring-1 ring-white/10 sm:p-8">
            <p className="font-pixel text-[11px] tracking-[0.16em] text-primary">OREYARD</p>
            <p className="mt-3 text-[22px] leading-snug font-semibold tracking-[-0.02em]">
              {hindi ? "अपने PC पर, दोस्तों के लिए, मुफ़्त Minecraft server." : "A free Minecraft server for your friends, on your own PC."}
            </p>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              {hindi
                ? "Windows, Mac और Linux के लिए। एक क्लिक में शुरू, एक address से दोस्त कहीं से भी जुड़ें।"
                : "For Windows, Mac and Linux. One click starts it, one address lets friends in from anywhere, and every game is backed up."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/download" className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-[14px] font-medium text-primary-foreground transition hover:brightness-110">
                {hindi ? "Download करें" : "Download Oreyard"}
              </Link>
              <Link href="/guide" className="inline-flex h-10 items-center rounded-full px-5 text-[14px] text-foreground/80 ring-1 ring-white/15 transition hover:bg-white/[0.06]">
                {hindi ? "Guide पढ़ें" : "Read the guide"}
              </Link>
            </div>
          </section>

          {next.length > 0 && (
            <section aria-labelledby="next" className="mt-16" lang="en">
              <h2 id="next" className="mb-5 font-pixel text-[11px] tracking-[0.16em] text-foreground/45">
                READ NEXT
              </h2>
              <ul className="grid gap-3 sm:grid-cols-3">
                {next.map((n) => (
                  <li key={n.slug}>
                    <Link href={`/learn/${n.slug}`} className="block h-full rounded-xl p-4 ring-1 ring-white/10 transition hover:bg-white/[0.04]">
                      <span className="block text-[15px] leading-snug font-medium">{n.short}</span>
                      <span className="mt-1 block text-[13px] text-muted-foreground">{n.minutes} min read</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      </div>
    </main>
  )
}
