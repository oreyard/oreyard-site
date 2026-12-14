"use client"

import MaskedHeading from "@/components/MaskedHeading"
import Shuffle from "@/components/Shuffle"

/** The one thing Oreyard is for, written in the land itself. */
export function Statement() {
  return (
    <section aria-labelledby="statement" className="mx-auto max-w-6xl overflow-x-clip px-5 pt-20 pb-28 sm:px-8 sm:pt-28 sm:pb-40">
      <Shuffle
        text="WHY OREYARD"
        tag="p"
        className="mb-8 font-pixel text-[12px] tracking-[0.14em] text-primary"
        shuffleTimes={2}
        triggerOnce
      />
      <MaskedHeading
        id="statement"
        tag="h2"
        text="Nobody should have to ask if the server's on."
        mediaType="image"
        src="/art/land-wide-day.webp"
        align="left"
        weight={650}
        tracking={-0.045}
        lineHeight={0.98}
        textScale={0.083}
        fillScale={1.2}
        parallax={24}
        drift={12}
        brightness={1.25}
        saturation={1.1}
        reveal="scale"
        trigger="view"
      />
      <p className="mt-10 max-w-xl text-[18px] leading-relaxed text-muted-foreground">
        Oreyard turns your PC into the place where everyone meets. It starts the world, lets your
        friends in, keeps every build safe and stays out of the way, so you can just play.
      </p>
    </section>
  )
}
