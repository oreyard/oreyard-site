"use client"

import { ArrowUpRight } from "lucide-react"

import BlurText from "@/components/BlurText"
import PixelBlast from "@/components/PixelBlast"
import ShinyText from "@/components/ShinyText"
import { Button } from "@/components/ui/button"
import { GitHubIcon } from "@/components/site/brand"
import { DownloadButton } from "@/components/site/download-button"
import { useReducedMotion } from "@/lib/browser"
import { site } from "@/lib/site"

type Props = {
  version: string
  releaseUrl: string
  links: { windows?: string; linux?: string }
}

export function Hero({ version, releaseUrl, links }: Props) {
  const still = useReducedMotion()
  return (
    <section id="top" className="relative isolate flex min-h-[92svh] flex-col items-center overflow-hidden px-5 pt-36 pb-24 sm:pt-44">
      {/* Green pixels that drift and ripple where you click: blocks of ore in the dark. */}
      {/* Faded where the words are, and towards the bottom, so it frames the words instead of crossing them. */}
      <div className="absolute inset-0 -z-10 opacity-35 sm:opacity-75 [mask-image:linear-gradient(to_bottom,#000_55%,transparent_95%)]">
        <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_46%_38%_at_50%_46%,rgb(0_0_0/0.12),#000_100%)]">
        <PixelBlast
          variant="square"
          pixelSize={5}
          color="#5fc655"
          accentColor="#8be35c"
          patternScale={2.4}
          patternDensity={0.9}
          pixelSizeJitter={0.15}
          enableRipples={!still}
          rippleSpeed={0.35}
          rippleThickness={0.12}
          rippleIntensityScale={1.2}
          speed={still ? 0 : 0.35}
          edgeFade={0.28}
          transparent
          autoPauseOffscreen
        />
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-48 bg-gradient-to-b from-transparent to-background" />

      <a
        href={releaseUrl}
        target="_blank"
        rel="noreferrer"
        className="group mb-8 inline-flex items-center gap-2.5 rounded-full border bg-background/50 py-1 pr-3 pl-1 text-[13px] backdrop-blur-md transition-colors hover:border-primary/40"
      >
        <span className="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-[11px] font-medium text-primary">v{version}</span>
        <ShinyText text="A whole new look, and your own skin" color="#9aa59f" shineColor="#f2f5f2" speed={3.2} />
        <ArrowUpRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </a>

      <h1 className="sr-only">Oreyard: your Minecraft world, ready when your friends are.</h1>
      <div aria-hidden className="flex flex-col items-center text-center font-medium tracking-[-0.045em] text-balance">
        <BlurText
          text="Your Minecraft world,"
          animateBy="words"
          delay={90}
          stepDuration={0.45}
          className="justify-center text-[clamp(2.5rem,6.6vw,5.6rem)] leading-[1]"
        />
        <BlurText
          text="ready when your friends are."
          animateBy="words"
          delay={90}
          stepDuration={0.45}
          className="justify-center text-[clamp(2.5rem,6.6vw,5.6rem)] leading-[1] text-foreground/45"
        />
      </div>

      <p className="mt-7 max-w-xl text-center text-[17px] leading-relaxed text-muted-foreground text-balance sm:text-lg">
        Oreyard runs a Minecraft world for your friends, right on your own PC. Start it with one
        click, share one address, and see who&rsquo;s round the fire.
      </p>

      <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row">
        <DownloadButton links={links} />
        <Button asChild variant="ghost" size="lg" className="h-12 gap-2.5 rounded-full px-5 text-[15px] text-muted-foreground hover:text-foreground">
          <a href={site.github} target="_blank" rel="noreferrer">
            <GitHubIcon className="size-[18px]" />
            View the source
          </a>
        </Button>
      </div>
      <p className="mt-6 text-center font-mono text-[12px] tracking-wide text-muted-foreground/80">
        v{version} · Linux &amp; Windows · Free and open source
      </p>
    </section>
  )
}
