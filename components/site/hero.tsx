"use client"

import { ArrowUpRight } from "lucide-react"
import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "motion/react"
import { useLayoutEffect, useRef, useState } from "react"

import BlurText from "@/components/BlurText"
import CircularText from "@/components/CircularText"
import Shuffle from "@/components/Shuffle"
import { Button } from "@/components/ui/button"
import { OreyardWindow } from "@/components/site/app/window"
import { GitHubIcon } from "@/components/site/brand"
import { DownloadButton, type Links } from "@/components/site/download-button"
import { useReducedMotion } from "@/lib/browser"
import { cn } from "@/lib/utils"
import { site } from "@/lib/site"
import { ThemePick, TryTasks } from "@/components/site/try"

type Props = {
  version: string
  releaseUrl: string
  links: Links
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** The words on the land: what Oreyard is, and the way to get it. */
function Words({ version, releaseUrl, links }: Props) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col items-center px-5 pt-[clamp(5.5rem,13svh,9rem)] text-center">
      <a
        href={releaseUrl}
        target="_blank"
        rel="noreferrer"
        data-track="hero-release"
        className="pointer-events-auto group mb-5 inline-flex sm:mb-7 items-center gap-2 rounded-full bg-white/[0.06] py-1 pr-3 pl-1 text-[13px] text-foreground/80 ring-1 ring-white/10 backdrop-blur-md transition hover:bg-white/10"
      >
        <span className="rounded-full bg-primary px-2 py-0.5 font-pixel text-[11px] text-primary-foreground">{version ? `v${version}` : "NEW"}</span>
        Now with mods, plugins and shaders
        <ArrowUpRight className="size-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </a>

      <h1 className="sr-only">Oreyard: your Minecraft world, ready when your friends are.</h1>
      <div aria-hidden className="text-[clamp(2.4rem,5.2vw,4.6rem)] leading-[1] font-semibold tracking-[-0.045em]">
        <BlurText text="Your Minecraft world," animateBy="words" delay={80} stepDuration={0.4} className="justify-center" />
        <BlurText text="ready when your friends are." animateBy="words" delay={80} stepDuration={0.4} className="justify-center text-[#b9f5a8]" />
      </div>

      <p className="mt-4 max-w-[34rem] text-[15px] leading-relaxed text-balance text-foreground/70 sm:mt-5 sm:text-[17px]">
        Oreyard is a free Minecraft server app for Windows, Mac and Linux. It runs a world for your friends on your own PC: one
        click to start it, one address to share, no port forwarding, and everyone round the same fire.
      </p>

      {/* Side by side even on phones, so the words stay above the land. */}
      <div className="pointer-events-auto mt-6 flex flex-wrap items-center justify-center gap-2 sm:mt-8 sm:gap-3">
        <DownloadButton links={links} track="hero-download" />
        <Button asChild variant="ghost" size="lg" className="h-12 gap-2.5 rounded-full px-5 text-[15px] text-foreground/80 hover:bg-white/10 hover:text-foreground">
          <a href={site.github} target="_blank" rel="noreferrer" data-track="hero-github">
            <GitHubIcon className="size-[18px]" />
            <span className="sm:hidden">GitHub</span>
            <span className="hidden sm:inline">Source on GitHub</span>
          </a>
        </Button>
      </div>
      {/* Not on phones: there it would sit on the people. */}
      <div className="hidden sm:block">
        <Shuffle
          text="FREE · WINDOWS, MAC & LINUX · GPL-3.0"
          tag="p"
          className="mt-6 font-pixel text-[12px] tracking-[0.12em] text-foreground/55"
          shuffleTimes={2}
          duration={0.3}
          animationMode="evenodd"
          triggerOnce
        />
      </div>
    </div>
  )
}

/** A seal that turns slowly, in the bottom corner of the first screen. */
function Seal() {
  return (
    <div className="pointer-events-auto absolute right-[3%] bottom-[4%] z-10 hidden xl:block">
      <CircularText
        text="FREE · OPEN SOURCE · FOR FRIENDS · "
        size={136}
        fontSize={11}
        letterSpacing={2}
        spinDuration={26}
        onHover="slowDown"
        color="rgba(242,245,242,0.7)"
        className="font-pixel"
      >
        <img src="/logo.svg" alt="" width={44} height={44} className="size-11" />
      </CircularText>
    </div>
  )
}

/** Above the finished window. */
function Caption({ opacity, className }: { opacity?: MotionValue<number>; className?: string }) {
  return (
    <motion.div style={{ opacity }} className={cn("pointer-events-none flex flex-col items-center gap-1.5 text-center", className)}>
      <p className="font-pixel text-[11px] tracking-[0.16em] text-primary">THIS IS OREYARD</p>
      <p className="text-[clamp(1.1rem,2vw,1.5rem)] font-semibold tracking-[-0.02em]">Go on, click around. It&apos;s all yours.</p>
    </motion.div>
  )
}

/**
 * The opening screen, and what it turns into. It starts as the land with the words over it. As
 * you scroll, the words lift away and Oreyard's window builds itself round the same land: the
 * rail slides in, then the bar along the top, then Home's words and buttons. Then it's the app,
 * and every part of it works.
 */
export function Hero(props: Props) {
  const reduced = useReducedMotion()
  const track = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] })

  // The stage's size, so the window knows where it ends up.
  const [size, setSize] = useState({ w: 1440, h: 900 })
  const [narrow, setNarrow] = useState(false)
  // Until the stage is measured, the window simply fills it: drawn at the guess (1440 x 900) and then
  // shrunk, it moved the land on phones (Search Console's layout shift, 0.48).
  const [measured, setMeasured] = useState(false)

  const still = useMotionValue(0)
  const build = useTransform(scrollYProgress, [0.1, 0.62], [0, 1], { clamp: true })
  const eased = useTransform(build, ease)
  // Where the window ends up: room above it for the caption and themes, below for things to try.
  const gap = narrow ? 76 : 120
  // Below 1200 px the things to try wrap onto a second line: leave room for it.
  const below = narrow ? 12 : size.w < 1200 ? 120 : 76
  const finalHeight = Math.min(narrow ? 720 : 780, size.h - gap - below)
  // The size lives in state, not in motion values: each render works the size out again, which
  // the development server's double mount can't break (a size change there was once lost).
  const width = useTransform(eased, (t) => mix(size.w, narrow ? size.w - 16 : Math.min(1240, size.w - 80), t))
  const height = useTransform(eased, (t) => mix(size.h, finalHeight, t))
  const top = useTransform(eased, (t) => t * gap)
  const radius = useTransform(eased, (t) => t * 18)
  const shadow = useTransform(eased, (t) => `0 40px 120px -30px rgb(0 0 0 / ${0.9 * t}), 0 0 0 1px rgb(255 255 255 / ${0.1 * t})`)

  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const measure = () => {
      setSize((old) => (old.w === el.clientWidth && old.h === el.clientHeight ? old : { w: el.clientWidth, h: el.clientHeight }))
      setNarrow(el.clientWidth < 768)
      setMeasured(true)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [reduced])

  const wordsOpacity = useTransform(scrollYProgress, [0, 0.1], [1, 0])
  const wordsY = useTransform(scrollYProgress, [0, 0.1], [0, -70])
  // Gone, not just see-through: the tagline's own animation would show it again.
  const wordsDisplay = useTransform(wordsOpacity, (o) => (o > 0.01 ? "block" : "none"))
  const caption = useTransform(build, [0.8, 1], [0, 1])
  const captionEvents = useTransform(caption, (o) => (o > 0.5 ? "auto" : "none"))

  const [ready, setReady] = useState(false)
  useMotionValueEvent(build, "change", (v) => setReady(v > 0.97))

  if (reduced) {
    // Without motion: the land and the words, then the app, each standing still.
    return (
      <>
        <section id="top" className="relative isolate h-[100svh] min-h-[640px] overflow-hidden">
          <div className="absolute inset-0">
            <OreyardWindow build={still} ready={false} />
          </div>
          <div className="absolute inset-x-0 top-0 h-[62%] bg-gradient-to-b from-[#0b1a22] via-[#0b1a22]/80 to-transparent sm:h-[45%] sm:via-transparent" />
          <div className="pointer-events-none relative z-10">
            <Words {...props} />
          </div>
          <Seal />
        </section>
        <section aria-label="Try Oreyard" className="mx-auto flex max-w-[1240px] flex-col gap-6 px-2 pt-20 sm:px-10">
          <div className="flex flex-col items-center gap-5 md:flex-row md:items-end md:justify-between">
            <Caption className="md:items-start md:text-left" />
            <ThemePick />
          </div>
          <div className="h-[min(780px,85svh)] overflow-hidden rounded-[18px] shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9)] ring-1 ring-white/10">
            <OreyardWindow />
          </div>
          <TryTasks />
        </section>
      </>
    )
  }

  return (
    <>
    <section id="top" aria-label="Oreyard" ref={track} className="relative h-[280svh]">
      <div ref={stage} className="sticky top-0 h-[100svh] min-h-[640px] overflow-hidden">
        <motion.div
          style={measured ? { width, height, top, borderRadius: radius, boxShadow: shadow } : { width: "100%", height: "100%", top: 0 }}
          className="absolute left-1/2 z-0 -translate-x-1/2 overflow-hidden"
        >
          <OreyardWindow build={build} ready={ready} />
        </motion.div>

        {!narrow && (
          <>
            <motion.div
              style={{ opacity: caption, pointerEvents: captionEvents, top: gap - 68 }}
              className="absolute inset-x-0 z-10 mx-auto flex max-w-[1240px] items-end justify-center gap-6 px-10 lg:justify-between"
            >
              {/* On a tablet there's only room for the themes: the words would run into them. */}
              <Caption className="hidden items-start text-left lg:flex" />
              <ThemePick />
            </motion.div>
            <motion.div style={{ opacity: caption, pointerEvents: captionEvents, top: gap + finalHeight + 22 }} className="absolute inset-x-0 z-10 px-10">
              <TryTasks inline />
            </motion.div>
          </>
        )}

        <motion.div style={{ opacity: wordsOpacity, y: wordsY, display: wordsDisplay }} className="pointer-events-none absolute inset-0 z-10">
          {/* The sky darkens towards the top, so the words read on any screen. */}
          <div className="absolute inset-x-0 top-0 h-[62%] bg-gradient-to-b from-[#0b1a22] via-[#0b1a22]/80 to-transparent sm:h-[45%] sm:via-transparent" />
          <div className="relative">
            <Words {...props} />
          </div>
          <Seal />
        </motion.div>
      </div>
    </section>
    {narrow && (
      <div className="flex flex-col gap-6 px-4 pt-6 pb-4">
        <ThemePick />
        <TryTasks />
      </div>
    )}
    </>
  )
}
