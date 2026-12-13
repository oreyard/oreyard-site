"use client"

import Link from "next/link"
import { useState } from "react"

import Aurora from "@/components/Aurora"
import ClickSpark from "@/components/ClickSpark"
import GlowCursor from "@/components/GlowCursor"
import PixelSnow from "@/components/PixelSnow"
import { DownloadButton } from "@/components/site/download-button"
import { World } from "@/components/site/world"
import { cn } from "@/lib/utils"

/**
 * Night on the land, the fire out. Northern lights move over the hills, snow falls in pixels, and
 * your cursor carries a little firelight. Reach for the button and morning comes.
 */
export function Finale({ links }: { links: { windows?: string; linux?: string } }) {
  const [morning, setMorning] = useState(false)
  return (
    <section aria-label="Download Oreyard" className="relative isolate h-[100svh] min-h-[640px] overflow-hidden bg-[#070c14]">
      <div className="absolute inset-0">
        <ClickSpark sparkColor={["#ffd37a", "#ff9e45", "#ffefb8"]} shape="dot" sparkCount={10} sparkRadius={34} sparkSize={5} gravity={0.6}>
          <World time="night" />
          <World time="day" className={cn("transition-opacity duration-[1600ms] ease-out", morning ? "opacity-100" : "opacity-0")} />
          <div className={cn("absolute inset-x-0 top-0 h-[60%] transition-opacity duration-1000", morning ? "opacity-0" : "opacity-100")}>
            <Aurora colorStops={["#2f8f4e", "#8be35c", "#3fb6a8"]} amplitude={0.9} blend={0.6} speed={0.6} direction="top" opacity={0.55} />
          </div>
          <PixelSnow className="absolute inset-0" variant="square" color="#e8f3ff" density={0.25} speed={0.35} flakeSize={0.8} pixelSize={3} depth={3} opacity={0.55} wind={0.15} />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-background to-transparent" />
        </ClickSpark>
      </div>
      {/* Firelight that follows the cursor, laid over the land so it lights it. */}
      <GlowCursor
        color="#ffb35c"
        secondaryColor="#ff7a3c"
        intensity={0.55}
        trailWidth={0.7}
        glow={0.8}
        quality="medium"
        blendMode="screen"
        className="!pointer-events-none !absolute inset-0 z-[5]"
      />

      <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-6xl flex-col items-center px-5 pt-[clamp(7rem,20svh,12rem)] text-center">
        <h2 className="text-[clamp(3.2rem,9vw,8rem)] leading-[0.9] font-semibold tracking-[-0.055em] text-balance">
          Light the fire.
        </h2>
        <p className="mt-6 max-w-md text-[17px] leading-relaxed text-foreground/70 text-balance">
          Your friends are one address away. Free, for Linux and Windows.
        </p>
        <div
          className="pointer-events-auto mt-10"
          onPointerEnter={() => setMorning(true)}
          onPointerLeave={() => setMorning(false)}
          onFocus={() => setMorning(true)}
          onBlur={() => setMorning(false)}
        >
          <DownloadButton links={links} track="finale-download" />
        </div>
        <Link href="/download" data-track="finale-other-systems" className="pointer-events-auto mt-5 text-[14px] text-foreground/60 transition-colors hover:text-foreground">
          Other systems and every version →
        </Link>
      </div>
    </section>
  )
}
