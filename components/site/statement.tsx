"use client"

import ScrollReveal from "@/components/ScrollReveal"

/** One sentence that says what Oreyard is for, lit up word by word as you scroll. */
export function Statement() {
  return (
    <section aria-label="Why Oreyard" className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-32">
      <div className="grid gap-8 md:grid-cols-[180px_1fr]">
        <p className="pt-3 font-mono text-[12px] tracking-wide text-muted-foreground">WHY OREYARD</p>
        <ScrollReveal
          baseOpacity={0.12}
          enableBlur
          blurStrength={4}
          baseRotation={0}
          textClassName="text-[clamp(1.6rem,3.4vw,2.75rem)] leading-[1.18] font-normal tracking-[-0.025em]"
        >
          &ldquo;Is the server on?&rdquo; Your friends shouldn&rsquo;t have to ask. Oreyard turns your PC into
          the place where everyone meets: it starts the world, lets your friends in, keeps every build
          safe, and gets out of the way so you can play.
        </ScrollReveal>
      </div>
    </section>
  )
}
