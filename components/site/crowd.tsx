"use client"

import LogoLoop from "@/components/LogoLoop"

/** Made-up friends, drawn by the same code that draws them in the app. */
const PEOPLE = [
  "RiyaPlays_07", "KabirBuilds", "MeeraMoon_", "AmanTheGreat7", "Zara_x", "NeelCrafts", "Ishaan.mp4", "TaraTorch",
  "dev_on_dirt", "Aarav", "PixelPia", "Kiko", "SamTheMiner", "Noor", "OakAndAsh", "Vihaan_YT",
]

function file(name: string) {
  return name.toLowerCase().replace(".", "-")
}

/** A slow line of little people walking by, each in their own clothes. */
export function Crowd() {
  const logos = PEOPLE.map((name) => ({
    node: (
      <span className="flex flex-col items-center gap-3">
        <img src={`/art/person-${file(name)}.png`} alt="" width={40} height={80} className="pixelated h-20 w-10" />
        <span className="rounded-md border bg-card px-2 py-0.5 font-mono text-[11px] text-foreground/75">{name}</span>
      </span>
    ),
    title: name,
  }))
  return (
    <section aria-label="Friends" className="relative pt-28 pb-8 sm:pt-36">
      <p className="mb-12 text-center text-[13px] font-medium tracking-wide text-muted-foreground">
        Made for the people you actually play with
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
    </section>
  )
}
