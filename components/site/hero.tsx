"use client"

import { ArrowUpRight } from "lucide-react"

import BlurText from "@/components/BlurText"
import CircularText from "@/components/CircularText"
import ClickSpark from "@/components/ClickSpark"
import Shuffle from "@/components/Shuffle"
import { Button } from "@/components/ui/button"
import { GitHubIcon } from "@/components/site/brand"
import { DownloadButton } from "@/components/site/download-button"
import { World, type Person } from "@/components/site/world"
import { site } from "@/lib/site"

type Props = {
  version: string
  releaseUrl: string
  links: { windows?: string; linux?: string }
}

/** Friends round the fire, the way Oreyard's Home shows them. Made up. */
const PEOPLE: Person[] = [
  { name: "KabirBuilds", x: -230 },
  { name: "RiyaPlays_07", x: -120, says: "the bridge is done, come and see" },
  { name: "MeeraMoon_", x: 120 },
  { name: "Zara_x", x: 236 },
]

/** Embers, when you click anywhere on the land. */
const EMBERS = ["#ffd37a", "#ff9e45", "#ffefb8", "#f0703a"]

export function Hero({ version, releaseUrl, links }: Props) {
  return (
    <section id="top" className="relative isolate h-[100svh] min-h-[640px] overflow-hidden bg-[#0b1a22]">
      <div className="absolute inset-x-0 top-[30%] bottom-0">
      <ClickSpark sparkColor={EMBERS} shape="dot" sparkCount={10} sparkRadius={34} sparkSize={5} gravity={0.6} duration={650}>
        <World time="day" people={PEOPLE} />
        {/* The sky darkens towards the top, so the words read on any screen. */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[45%] bg-gradient-to-b from-[#0b1a22] to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-background" />
      </ClickSpark>
      </div>

      <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-6xl flex-col items-center px-5 pt-[clamp(6.5rem,15svh,9rem)] text-center">
        <a
          href={releaseUrl}
          target="_blank"
          rel="noreferrer"
          className="pointer-events-auto group mb-7 inline-flex items-center gap-2 rounded-full bg-white/[0.06] py-1 pr-3 pl-1 text-[13px] text-foreground/80 ring-1 ring-white/10 backdrop-blur-md transition hover:bg-white/10"
        >
          <span className="rounded-full bg-primary px-2 py-0.5 font-pixel text-[11px] text-primary-foreground">v{version}</span>
          Everyone in their own skin
          <ArrowUpRight className="size-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </a>

        <h1 className="sr-only">Oreyard: your Minecraft world, ready when your friends are.</h1>
        <div aria-hidden className="text-[clamp(2.4rem,5.2vw,4.6rem)] leading-[1] font-semibold tracking-[-0.045em]">
          <BlurText text="Your Minecraft world," animateBy="words" delay={80} stepDuration={0.4} className="justify-center" />
          <BlurText text="ready when your friends are." animateBy="words" delay={80} stepDuration={0.4} className="justify-center text-[#b9f5a8]" />
        </div>

        <p className="mt-5 max-w-[34rem] text-[17px] leading-relaxed text-foreground/70 text-balance">
          Oreyard runs a world for your friends on your own PC. One click to start it, one address to
          share, and everyone round the same fire.
        </p>

        <div className="pointer-events-auto mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <DownloadButton links={links} />
          <Button asChild variant="ghost" size="lg" className="h-12 gap-2.5 rounded-full px-5 text-[15px] text-foreground/80 hover:bg-white/10 hover:text-foreground">
            <a href={site.github} target="_blank" rel="noreferrer">
              <GitHubIcon className="size-[18px]" />
              Source on GitHub
            </a>
          </Button>
        </div>
        <Shuffle
          text="FREE · LINUX & WINDOWS · GPL-3.0"
          tag="p"
          className="mt-6 font-pixel text-[12px] tracking-[0.12em] text-foreground/55"
          shuffleTimes={2}
          duration={0.3}
          animationMode="evenodd"
          triggerOnce
        />
      </div>

      {/* A seal that turns slowly, pinned to the sky. */}
      <div className="absolute top-[17%] right-[4%] z-10 hidden xl:block">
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
    </section>
  )
}
