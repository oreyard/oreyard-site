"use client"

import { useState } from "react"

import PixelSwap from "@/components/PixelSwap"
import RubberSegment from "@/components/RubberSegment"

/** The app's five themes, with the colour each one wears. */
const THEMES = [
  { id: "emerald", name: "Emerald", color: "#5fc655" },
  { id: "diamond", name: "Diamond", color: "#58c7ea" },
  { id: "amethyst", name: "Amethyst", color: "#b794f6" },
  { id: "copper", name: "Copper", color: "#f08a4b" },
  { id: "quartz", name: "Quartz", color: "#e9ece6" },
] as const

type ThemeId = (typeof THEMES)[number]["id"]

function Shot({ id }: { id: ThemeId }) {
  return (
    <img
      src={`/shots/home-${id}.webp`}
      srcSet={`/shots/home-${id}-1300.webp 1300w, /shots/home-${id}.webp 2600w`}
      sizes="(min-width: 1200px) 1152px, 96vw"
      alt={`Oreyard's Home in the ${id} theme.`}
      width={2600}
      height={1700}
      className="size-full object-cover"
      draggable={false}
    />
  )
}

/**
 * Pick a theme and the new one builds in block by block, the way a world loads. Two layers take
 * turns: the hidden one gets the new theme, then the swap shows it.
 */
export function Themes() {
  const [layers, setLayers] = useState<[ThemeId, ThemeId]>(["emerald", "diamond"])
  const [showSecond, setShowSecond] = useState(false)
  const current = showSecond ? layers[1] : layers[0]
  const glow = THEMES.find((t) => t.id === current)!.color

  function pick(id: string) {
    const theme = id as ThemeId
    if (theme === current) return
    if (showSecond) {
      setLayers(([, second]) => [theme, second])
      setShowSecond(false)
    } else {
      setLayers(([first]) => [first, theme])
      setShowSecond(true)
    }
  }

  return (
    <section aria-labelledby="themes-title" className="relative px-4 py-28 sm:px-6 sm:py-36">
      <div className="mx-auto mb-12 flex max-w-6xl flex-col items-center gap-4 text-center">
        <h2 id="themes-title" className="text-[clamp(2.4rem,5.4vw,4.5rem)] leading-[1] font-semibold tracking-[-0.045em]">
          Make it yours.
        </h2>
        <p className="max-w-md text-[16px] leading-relaxed text-muted-foreground">
          Five themes, one of them light. The land changes with them.
        </p>
      </div>

      <div className="relative mx-auto max-w-6xl">
        <div
          aria-hidden
          className="absolute inset-x-[15%] top-[10%] bottom-[15%] -z-10 rounded-full opacity-25 blur-[110px] transition-colors duration-700"
          style={{ backgroundColor: glow }}
        />
        <div className="overflow-hidden rounded-[18px] ring-1 ring-white/10 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9)] sm:rounded-[22px]">
          <PixelSwap
            firstContent={<Shot id={layers[0]} />}
            secondContent={<Shot id={layers[1]} />}
            active={showSecond}
            trigger="none"
            pattern="diagonal"
            pixelSize={26}
            gap={0}
            pixelRadius={0}
            duration={0.75}
            pixelDuration={0.28}
            randomness={0.35}
            aspectRatio="1300 / 850"
          />
        </div>
      </div>

      <div className="mt-10 flex justify-center">
        <RubberSegment
          aria-label="Theme"
          items={THEMES.map((t) => ({
            value: t.id,
            label: <span className="hidden sm:inline">{t.name}</span>,
            icon: <span className="size-2.5 rounded-full ring-1 ring-white/25" style={{ backgroundColor: t.color }} />,
          }))}
          value={current}
          onChange={pick}
          size="md"
          trackColor="rgb(255 255 255 / 0.06)"
          thumbColor="rgb(255 255 255 / 0.14)"
          textColor="#9aa59f"
          activeTextColor="#f2f5f2"
        />
      </div>
    </section>
  )
}
