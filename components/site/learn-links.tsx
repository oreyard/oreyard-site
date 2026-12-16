import Link from "next/link"

import { articles, comparisons } from "@/lib/learn"

/** Home's way into Learn: the questions people ask before they start, each a guide. */
export function LearnLinks() {
  const list = articles().filter((a) => a.lang === "en").slice(0, 6)
  const compare = comparisons()
  if (!list.length) return null
  return (
    <section aria-labelledby="learn-title" className="mx-auto max-w-6xl px-5 pt-24 sm:px-8 sm:pt-28">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-4">
          <p className="font-mono text-[12px] tracking-wide text-muted-foreground">LEARN</p>
          <h2 id="learn-title" className="max-w-2xl text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.02] font-medium tracking-[-0.04em]">
            New to Minecraft servers? Start here.
          </h2>
        </div>
        <Link href="/learn" data-track="home-all-guides" className="text-[15px] text-muted-foreground transition-colors hover:text-foreground">
          All guides →
        </Link>
      </div>
      <ul className="grid gap-px overflow-hidden rounded-2xl bg-white/[0.07] ring-1 ring-white/[0.07] sm:grid-cols-2 lg:grid-cols-3">
        {list.map((a) => (
          <li key={a.slug} className="bg-background">
            <Link href={`/learn/${a.slug}`} data-track="home-guide" className="group flex h-full flex-col gap-2 p-6 transition-colors hover:bg-white/[0.03]">
              <span className="text-[17px] leading-snug font-medium tracking-[-0.01em]">{a.title}</span>
              <span className="text-[14px] leading-relaxed text-muted-foreground">{a.description}</span>
              <span className="mt-auto pt-3 font-mono text-[12px] text-foreground/45">
                {a.minutes} min read <span className="text-primary">→</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {compare.length > 0 && (
        <nav aria-label="Compare Oreyard" className="mt-6 flex flex-wrap items-baseline gap-x-5 gap-y-2">
          <span className="font-mono text-[12px] tracking-wide text-muted-foreground">USING SOMETHING ELSE?</span>
          {compare.map((a) => (
            <Link
              key={a.slug}
              href={`/learn/${a.slug}`}
              data-track="home-compare"
              className="text-[14px] text-foreground/75 underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              {a.short}
            </Link>
          ))}
        </nav>
      )}
    </section>
  )
}
