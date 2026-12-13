"use client"

import ScrollExpand from "@/components/ScrollExpand"

const ALT =
  "Oreyard's Home: two friends round a campfire on a pixel land, who came today, the world's day and how the PC is coping."

/**
 * The app's Home, small at first, growing to fill the screen as you scroll: you step inside it. A
 * phone screen is tall and the picture is wide, so there it simply shows whole.
 */
export function Expand() {
  return (
    <section aria-label="Oreyard's Home screen" className="relative bg-background">
      <div className="hidden md:block">
        <ScrollExpand
          useWindowScroll
          src="/shots/home-emerald.webp"
          alt={ALT}
          title="This is Home."
          startWidth={46}
          startHeight={52}
          startRadius={20}
          endRadius={0}
          mediaZoom={1.08}
          scrollDistance={1.1}
          holdDistance={0.5}
          overlayScrim={0}
        />
      </div>
      <div className="px-4 pt-24 md:hidden">
        <p className="mb-6 text-center text-[2.4rem] leading-none font-semibold tracking-[-0.045em]">This is Home.</p>
        <img
          src="/shots/home-emerald-1300.webp"
          alt={ALT}
          width={2600}
          height={1700}
          className="w-full rounded-2xl ring-1 ring-white/10"
        />
      </div>
    </section>
  )
}
