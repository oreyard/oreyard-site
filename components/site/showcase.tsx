"use client"

import { useState } from "react"

import AnimatedContent from "@/components/AnimatedContent"
import { cn } from "@/lib/utils"

/** The app's five themes, with the colour each one glows in. */
const THEMES = [
  { id: "emerald", name: "Emerald", color: "#5fc655", ground: "#0e1110" },
  { id: "diamond", name: "Diamond", color: "#58c7ea", ground: "#0d1116" },
  { id: "amethyst", name: "Amethyst", color: "#b794f6", ground: "#110f16" },
  { id: "copper", name: "Copper", color: "#f08a4b", ground: "#131010" },
  { id: "quartz", name: "Quartz", color: "#e9ece6", ground: "#f6f7f4" },
] as const

type ThemeId = (typeof THEMES)[number]["id"]

/** The app itself, big, in the theme you point at: the same way the app lets you try them on. */
export function Showcase() {
  const [theme, setTheme] = useState<ThemeId>("emerald")
  const current = THEMES.find((t) => t.id === theme)!
  return (
    <section aria-label="Oreyard, the app" className="relative px-4 sm:px-6">
      <AnimatedContent distance={120} tilt={14} scale={0.94} duration={1.2} ease="power3.out" threshold={0.05}>
        <div className="relative mx-auto max-w-6xl">
          {/* The glow under the window takes the theme's colour. */}
          <div
            aria-hidden
            className="absolute inset-x-[12%] top-[8%] bottom-[20%] -z-10 rounded-full opacity-30 blur-[120px] transition-[background-color] duration-700"
            style={{ backgroundColor: current.color }}
          />
          <div
            className="relative overflow-hidden rounded-[14px] border border-white/10 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9),0_0_0_1px_rgb(0_0_0/0.6)] sm:rounded-[20px]"
            style={{ backgroundColor: current.ground, aspectRatio: "1300 / 850" }}
          >
            {THEMES.map((t, index) => (
              <img
                key={t.id}
                src={`/shots/home-${t.id}.webp`}
                srcSet={`/shots/home-${t.id}-1300.webp 1300w, /shots/home-${t.id}.webp 2600w`}
                sizes="(min-width: 1200px) 1152px, 96vw"
                alt={index === 0 ? "Oreyard's Home: friends round a campfire on a pixel land, with who came today, the world's day and how the PC is doing." : ""}
                aria-hidden={index !== 0}
                width={2600}
                height={1700}
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "low"}
                className={cn(
                  "absolute inset-0 size-full object-cover transition-opacity duration-500 ease-out",
                  t.id === theme ? "opacity-100" : "opacity-0",
                )}
              />
            ))}
          </div>
        </div>
      </AnimatedContent>

      <div className="mt-10 flex flex-col items-center gap-4">
        <div role="radiogroup" aria-label="Theme" className="flex items-center gap-1 rounded-full border bg-card/80 p-1 backdrop-blur">
          {THEMES.map((t) => (
            <button
              key={t.id}
              role="radio"
              aria-checked={t.id === theme}
              onClick={() => setTheme(t.id)}
              onPointerEnter={() => setTheme(t.id)}
              className={cn(
                "flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] transition-colors sm:px-3.5",
                t.id === theme ? "bg-foreground/10 text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span
                className="size-2.5 rounded-full ring-1 ring-white/20"
                style={{ backgroundColor: t.color }}
              />
              <span className="hidden sm:inline">{t.name}</span>
            </button>
          ))}
        </div>
        <p className="text-[13px] text-muted-foreground">Five themes. Point at one to try it on, just like in the app.</p>
      </div>
    </section>
  )
}
