"use client"

import DotGrid from "@/components/DotGrid"
import { DownloadButton } from "@/components/site/download-button"

/** The last push: the land at dawn, and the button. */
export function Finale({ links }: { links: { windows?: string; linux?: string } }) {
  return (
    <section aria-label="Download Oreyard" className="relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-20 opacity-60 [mask-image:linear-gradient(to_bottom,#000,transparent_70%)]">
        <DotGrid dotSize={2} gap={22} baseColor="#1b231f" activeColor="#5fc655" proximity={130} shockRadius={220} shockStrength={4} />
      </div>
      <picture className="absolute inset-x-0 bottom-0 -z-10">
        <source media="(max-width: 700px)" srcSet="/art/land-narrow-day.webp" />
        <img src="/art/land-wide-day.webp" alt="" className="pixelated h-[min(70vw,640px)] w-full object-cover object-bottom" />
      </picture>
      <div className="absolute inset-x-0 bottom-0 -z-10 h-[min(70vw,640px)] bg-gradient-to-b from-background via-background/40 to-background/10" />

      <div className="mx-auto flex min-h-[86svh] max-w-6xl flex-col items-center px-5 pt-28 pb-[min(52vw,420px)] text-center sm:pt-36">
        <h2 className="text-[clamp(3rem,9vw,8rem)] leading-[0.92] font-medium tracking-[-0.055em] text-balance">
          Light the fire.
        </h2>
        <p className="mt-6 max-w-md text-[17px] leading-relaxed text-muted-foreground text-balance">
          Your friends are one address away. Free, for Linux and Windows.
        </p>
        <div className="mt-10">
          <DownloadButton links={links} />
        </div>
      </div>
    </section>
  )
}
