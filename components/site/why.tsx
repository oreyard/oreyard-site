"use client"

import CountUp from "@/components/CountUp"
import SpotlightCard from "@/components/SpotlightCard"
import { cn } from "@/lib/utils"

const card = "rounded-[22px] border p-7 shadow-none sm:p-8"
const surface = { "--spotlight-card-surface": "#0b0e0d" } as React.CSSProperties

function Big({ children }: { children: React.ReactNode }) {
  return <div className="text-[clamp(3.5rem,7vw,5.5rem)] leading-none font-medium tracking-[-0.05em] tabular">{children}</div>
}

/** Why it's worth it, in numbers that are true. */
export function Why() {
  return (
    <section aria-labelledby="why-title" className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-28">
      <div className="mb-14 flex flex-col gap-4">
        <p className="font-mono text-[12px] tracking-wide text-muted-foreground">YOURS</p>
        <h2 id="why-title" className="max-w-3xl text-[clamp(2.4rem,5.6vw,4.75rem)] leading-[1] font-medium tracking-[-0.04em] text-balance">
          Your PC. Your world. Your rules.
        </h2>
      </div>

      <div className="grid gap-3 md:grid-cols-6">
        {/* The big one: the world lives on your PC. */}
        <SpotlightCard
          spotlightColor="#5fc655"
          intensity={0.35}
          className={cn(card, "relative min-h-[380px] overflow-hidden p-0 sm:p-0 md:col-span-4 md:row-span-2 md:min-h-[460px]")}
          style={surface}
        >
          <img
            src="/art/land-wide-night.webp"
            alt=""
            className="pixelated absolute inset-0 size-full object-cover object-[50%_80%]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0b0e0d] via-[#0b0e0d]/40 via-35% to-transparent to-70%" />
          <div className="relative flex h-full flex-col p-7 sm:p-9">
            <h3 className="max-w-md text-[clamp(1.6rem,2.6vw,2.25rem)] leading-[1.1] font-normal tracking-[-0.03em]">
              No rented server. No monthly bill.
            </h3>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
              Your world is a folder on your own PC. It&rsquo;s there when you want it, and it&rsquo;s yours
              for as long as you keep it.
            </p>
          </div>
        </SpotlightCard>

        <SpotlightCard spotlightColor="#5fc655" intensity={0.4} className={cn(card, "md:col-span-2")} style={surface}>
          <Big>
            <span className="text-foreground/40">€</span>
            <CountUp from={0} to={20} direction="down" duration={1.6} />
          </Big>
          <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
            Free and open source. No account, no ads, nothing to pay later.
          </p>
        </SpotlightCard>

        <SpotlightCard spotlightColor="#5fc655" intensity={0.4} className={cn(card, "md:col-span-2")} style={surface}>
          <Big>
            <CountUp from={0} to={1} duration={1} />
            <span className="ml-3 text-[0.42em] font-normal tracking-[-0.02em] text-foreground/55">click</span>
          </Big>
          <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">
            To start your world, and one more to stop it. Oreyard always stops it safely, so nothing is lost.
          </p>
        </SpotlightCard>

        <SpotlightCard spotlightColor="#5fc655" intensity={0.4} className={cn(card, "md:col-span-3")} style={surface}>
          <div className="flex items-center gap-4">
            {["riyaplays_07", "kabirbuilds", "meeramoon_", "neelcrafts", "zara_x"].map((name, i) => (
              <img
                key={name}
                src={`/art/face-${name}.png`}
                alt=""
                width={44}
                height={44}
                className="pixelated -ml-4 size-11 rounded-[10px] ring-4 ring-[#0b0e0d] first:ml-0"
                style={{ zIndex: 5 - i }}
              />
            ))}
          </div>
          <h3 className="mt-7 text-[22px] leading-tight font-normal tracking-[-0.02em]">Friends with or without a bought Minecraft.</h3>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            Choose &ldquo;Some use TLauncher&rdquo; and everyone on your list can play, with your list as the lock.
          </p>
        </SpotlightCard>

        <SpotlightCard spotlightColor="#5fc655" intensity={0.4} className={cn(card, "md:col-span-3")} style={surface}>
          <div className="flex h-11 items-center gap-2 font-mono text-[13px] text-muted-foreground">
            <span className="size-2 rounded-full bg-primary shadow-[0_0_12px_#5fc655]" />
            friends can join · checked just now
          </div>
          <h3 className="mt-7 text-[22px] leading-tight font-normal tracking-[-0.02em]">It tells you why a friend can&rsquo;t get in.</h3>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            Not on your list, or your world can&rsquo;t be reached from outside: Oreyard says which, and what to do.
          </p>
        </SpotlightCard>
      </div>
    </section>
  )
}
