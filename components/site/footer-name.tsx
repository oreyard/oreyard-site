"use client"

import { useRef } from "react"

import VariableProximity from "@/components/VariableProximity"

/**
 * Oreyard's name, big, at the foot of every page. Near the cursor its square pixels change shape
 * (Geist Pixel's ELSH axis) and brighten, like ore catching the light; away from it they settle back.
 */
export function FooterName() {
  const box = useRef<HTMLDivElement>(null)
  return (
    <div
      ref={box}
      aria-hidden
      className="overflow-hidden select-none [mask-image:linear-gradient(#000_45%,transparent_96%)] pt-6"
    >
      <p className="-mb-[0.14em] text-center font-pixel text-[clamp(4.5rem,21vw,19rem)] leading-none tracking-[-0.02em]">
        <VariableProximity
          label="Oreyard"
          containerRef={box}
          fromFontVariationSettings="'ELSH' 0"
          toFontVariationSettings="'ELSH' 100"
          radius={360}
          falloff="gaussian"
          smoothing={0.14}
          fromColor="#1d3a1c"
          toColor="#8be35c"
          lift={0.04}
          style={{ fontFamily: "var(--font-pixel)" }}
        />
      </p>
    </div>
  )
}
