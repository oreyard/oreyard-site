"use client"

import LogoLoop from "@/components/LogoLoop"
import { file } from "@/components/site/world"

/** Made-up friends, drawn by the same code that draws them in the app. */
const PEOPLE = [
  "RiyaPlays_07", "KabirBuilds", "MeeraMoon_", "AmanTheGreat7", "Zara_x", "NeelCrafts", "Ishaan.mp4", "TaraTorch",
  "dev_on_dirt", "Aarav", "PixelPia", "Kiko", "SamTheMiner", "Noor", "OakAndAsh", "Vihaan_YT",
]


/** A slow line of little people walking by, each in their own clothes. */
export function Crowd() {
  const logos = PEOPLE.map((name) => ({
    node: (
      <span className="flex flex-col items-center gap-2">
        <span className="rounded-[5px] bg-white/[0.06] px-1.5 py-0.5 font-pixel text-[11px] text-foreground/75 ring-1 ring-white/10">{name}</span>
        <img src={`/art/person-${file(name)}.png`} alt="" width={40} height={80} className="pixelated idle h-20 w-10" style={{ ["--dot" as string]: "-2.5px" }} />
      </span>
    ),
    title: name,
  }))
  return (
    <section aria-label="Friends" className="relative pt-24 sm:pt-32">
      <p className="mb-10 text-center font-pixel text-[12px] tracking-[0.14em] text-muted-foreground">
        MADE FOR THE PEOPLE YOU ACTUALLY PLAY WITH
      </p>
      <LogoLoop
        logos={logos}
        speed={36}
        gap={56}
        logoHeight={112}
        pauseOnHover
        fadeOut
        fadeOutColor="#070908"
        ariaLabel="Friends walking by"
      />
      {/* The grass they walk on: a strip of the land itself. */}
      <div aria-hidden className="pixelated -mt-[2px] h-[72px] bg-[url(/art/ground.webp)] bg-[length:auto_72px] bg-repeat-x" />
    </section>
  )
}
