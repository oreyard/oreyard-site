"use client"

import { History, Wifi, Globe } from "lucide-react"
import { useEffect, useState, useSyncExternalStore } from "react"

import AnimatedList from "@/components/AnimatedList"
import Counter from "@/components/Counter"
import FadeContent from "@/components/FadeContent"
import HoldButton from "@/components/HoldButton"
import Radar from "@/components/Radar"
import SloshGauge from "@/components/SloshGauge"
import SquishSwitch from "@/components/SquishSwitch"
import SwipeToast from "@/components/SwipeToast"
import TearTicket from "@/components/TearTicket"
import { file } from "@/components/site/world"
import { cn } from "@/lib/utils"

/** A tile in the grid: what it is, one line about it, and the thing itself to play with. */
function Tile({
  title,
  text,
  className,
  children,
  index,
}: {
  title: string
  text: string
  className?: string
  children: React.ReactNode
  index: number
}) {
  return (
    <FadeContent effect="pixel" duration={0.9} delay={index * 0.08} className={cn("h-full", className)}>
      <div className="flex h-full flex-col overflow-hidden rounded-[24px] border border-white/[0.07] bg-[#0c100f]">
        <div className="relative flex min-h-[220px] flex-1 items-center justify-center overflow-hidden">{children}</div>
        <div className="border-t border-white/[0.06] px-6 py-5">
          <h3 className="text-[16px] font-semibold tracking-[-0.01em]">{title}</h3>
          <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{text}</p>
        </div>
      </div>
    </FadeContent>
  )
}

function Face({ name, size = 28 }: { name: string; size?: number }) {
  return (
    <img
      src={`/art/face-${file(name)}.png`}
      alt=""
      width={size}
      height={size}
      className="pixelated rounded-[7px]"
      style={{ width: size, height: size }}
    />
  )
}

/** The ticket you could hand a friend: the world on the left, its address on the stub. */
function Invite() {
  return (
    <TearTicket
      width={440}
      height={220}
      stubSize={140}
      image="/art/land-wide-day.webp"
      imageAlt=""
      background="#121816"
      stubBackground="#16201b"
      borderColor="rgba(255,255,255,0.08)"
      rotate={-3}
      ariaLabel="Tear off the stub with the address"
      className="max-w-full"
      stub={
        <div className="flex h-full flex-col justify-center gap-1.5 px-4 text-left">
          <span className="font-pixel text-[10px] tracking-[0.14em] text-primary">JOIN AT</span>
          <span className="font-mono text-[12px] leading-tight break-all text-foreground">192.168.1.24</span>
          <span className="text-[11px] text-muted-foreground">Your Wi-Fi</span>
        </div>
      }
    >
      <div className="flex h-full flex-col justify-end p-5 text-left">
        <span className="font-pixel text-[10px] tracking-[0.14em] text-white/70">ADMIT YOUR FRIENDS</span>
        <span className="mt-1 text-[22px] leading-tight font-semibold tracking-[-0.02em] text-white">Sunny Hills</span>
        <span className="text-[12px] text-white/70">Survival · Minecraft 26.3</span>
      </div>
    </TearTicket>
  )
}

const ACTIVITY = [
  { name: "RiyaPlays_07", title: "Riya came", meta: "21:04" },
  { name: "KabirBuilds", title: "Kabir: on my way", meta: "21:06" },
  { name: "MeeraMoon_", title: "Meera came", meta: "21:11" },
  { name: "Zara_x", title: "Zara: who took my pickaxe", meta: "21:15" },
  { name: "NeelCrafts", title: "Neel came for the first time", meta: "21:20" },
  { name: "KabirBuilds", title: "Kabir: the bridge is done", meta: "21:32" },
  { name: "TaraTorch", title: "Tara came", meta: "21:40" },
]

/** Who's here now, and what happened tonight. */
function HereNow() {
  return (
    <div className="flex h-full w-full flex-col gap-4 p-5">
      <div className="flex items-end justify-between">
        <div>
          <span className="font-pixel text-[10px] tracking-[0.14em] text-muted-foreground">HERE NOW</span>
          <div className="mt-1 flex items-baseline gap-2">
            <Counter value={4} fontSize={44} fontWeight={600} textColor="#f2f5f2" intro />
            <span className="text-[14px] text-muted-foreground">friends</span>
          </div>
        </div>
        <div className="flex -space-x-2">
          {["RiyaPlays_07", "KabirBuilds", "MeeraMoon_", "Zara_x"].map((name) => (
            <span key={name} className="rounded-[9px] ring-2 ring-[#0c100f]">
              <Face name={name} size={26} />
            </span>
          ))}
        </div>
      </div>
      <AnimatedList
        items={ACTIVITY.map((item, index) => ({
          id: index,
          title: item.title,
          meta: item.meta,
          icon: <Face name={item.name} size={26} />,
        }))}
        animation="slide"
        stagger={0.06}
        showGradients
        frame={false}
        theme="dark"
        accentColor="#5fc655"
        maxHeight={300}
        width="100%"
        gap={6}
        radius={12}
        style={{
          ["--al-tile" as string]: "linear-gradient(180deg, #19211d 0%, #141a17 100%)",
          ["--al-frame" as string]: "transparent",
        }}
      />
    </div>
  )
}

const JOINERS = ["KabirBuilds", "RiyaPlays_07", "NeelCrafts", "MeeraMoon_"]

/** The tap on the shoulder, again and again, a different friend each time. */
/** True only in the browser, after the page has loaded: false while the server makes the page. */
function useInBrowser() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
}

function Joined() {
  // The toast checks a browser feature the server can't see, so it's only drawn in the browser.
  const inBrowser = useInBrowser()
  const [turn, setTurn] = useState(0)
  const [open, setOpen] = useState(true)
  useEffect(() => {
    if (open) return
    const next = setTimeout(() => {
      setTurn((t) => t + 1)
      setOpen(true)
    }, 900)
    return () => clearTimeout(next)
  }, [open])
  const name = JOINERS[turn % JOINERS.length]
  return (
    <div className="min-h-[96px] w-full max-w-[330px] px-5">
      {inBrowser && <SwipeToast
        key={turn}
        inline
        open={open}
        onClose={() => setOpen(false)}
        icon={<Face name={name} size={30} />}
        title={`${name} joined Sunny Hills`}
        description="Riya and Meera are already there."
        actionLabel="Say hi"
        onAction={() => setOpen(false)}
        background="#151b18"
        color="#f2f5f2"
        fuseColor="#5fc655"
        duration={3800}
        fuse="bottom"
        radius={14}
        width={320}
      />}
    </div>
  )
}

/** Can friends reach the world? Wi-Fi only, or from anywhere. */
function Reach() {
  const [anywhere, setAnywhere] = useState(false)
  return (
    <>
      <div className="absolute inset-0">
      <Radar
        color="#5fc655"
        mode="sweep"
        speed={0.5}
        scale={anywhere ? 1.6 : 0.85}
        ringCount={4}
        targets={anywhere ? 6 : 2}
        glow={1.2}
        brightness={1.6}
        gridOpacity={0.7}
        lineWidth={1.2}
        fade={0}
        centerY={0.42}
        intro={false}
      />
      </div>
      <div className="relative z-10 mt-auto mb-5 flex items-center gap-3 rounded-full bg-[#0c100f]/85 py-2 pr-4 pl-3 ring-1 ring-white/10 backdrop-blur-md">
        {anywhere ? <Globe className="size-4 text-primary" /> : <Wifi className="size-4 text-primary" />}
        <span className="w-[8.5rem] text-[13px]">{anywhere ? "Friends anywhere" : "Friends on your Wi-Fi"}</span>
        <SquishSwitch
          checked={anywhere}
          onChange={setAnywhere}
          ariaLabel="From anywhere"
          trackColor="#2a312e"
          trackOnColor="#5fc655"
          thumbColor="#f2f5f2"
          thumbOnColor="#06150a"
          width={44}
          height={24}
        />
      </div>
    </>
  )
}

/** Bring back yesterday: hold, and it's back. */
function Restore() {
  return (
    <div className="flex w-full flex-col items-center gap-5 px-6">
      <div className="w-full max-w-[300px] divide-y divide-white/[0.06] rounded-xl bg-white/[0.03] text-[13px] ring-1 ring-white/[0.06]">
        {[
          ["Today", "20:15", "When it stopped"],
          ["Yesterday", "21:47", "When it stopped"],
          ["Monday", "16:20", "By you"],
        ].map(([day, time, why]) => (
          <div key={day} className="flex items-center gap-3 px-3.5 py-2.5">
            <History className="size-3.5 text-muted-foreground" />
            <span className="w-20">{day}</span>
            <span className="font-mono text-muted-foreground">{time}</span>
            <span className="ml-auto text-[12px] text-muted-foreground">{why}</span>
          </div>
        ))}
      </div>
      <HoldButton
        doneLabel="Yesterday is back"
        backgroundColor="#1b2420"
        fillColor="#5fc655"
        textColor="#f2f5f2"
        fillTextColor="#06150a"
        holdTime={1400}
        resetAfter={2400}
        radius={999}
        glow
      >
        Hold to bring back yesterday
      </HoldButton>
    </div>
  )
}

/** How much memory the world gets: drag the water. */
function Memory() {
  const [value, setValue] = useState(25)
  const gigabytes = Math.max(1, Math.round((value / 100) * 16))
  return (
    <div className="flex items-center gap-7">
      <SloshGauge
        value={value}
        onChange={setValue}
        interactive
        showValue={false}
        liquidColor="#5fc655"
        glassColor="rgba(255,255,255,0.06)"
        width={76}
        height={156}
        radius={18}
        ticks={4}
        ariaLabel="Memory for the world"
      />
      <div>
        <span className="font-pixel text-[10px] tracking-[0.14em] text-muted-foreground">MEMORY</span>
        <div className="mt-1 text-[40px] leading-none font-semibold tracking-[-0.03em] tabular-nums">
          {gigabytes}
          <span className="ml-1 text-[18px] font-normal text-muted-foreground">GB</span>
        </div>
        <span className="mt-2 block text-[12px] text-muted-foreground">of 16 GB on this PC</span>
      </div>
    </div>
  )
}

export function Demos() {
  return (
    <section id="features" aria-labelledby="demos-title" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-28 sm:px-8 sm:py-36">
      <div className="mb-14 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <h2 id="demos-title" className="max-w-2xl text-[clamp(2.4rem,5.4vw,4.5rem)] leading-[1] font-semibold tracking-[-0.045em] text-balance">
          It does the fiddly parts.
        </h2>
        <p className="max-w-xs text-[16px] leading-relaxed text-muted-foreground">
          Everything below is live. Tear it, flick it, hold it.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 lg:grid-rows-[auto_auto]">
        <Tile index={0} className="lg:col-span-2" title="One address to share" text="Oreyard gives your world an address. Send it however you like.">
          <div className="flex w-full justify-center px-6 py-8">
            <Invite />
          </div>
        </Tile>
        <Tile index={1} className="lg:row-span-2" title="Who's on, and what they said" text="Joins, chat and play time, kept for you even when you were away.">
          <HereNow />
        </Tile>
        <Tile index={2} title="Can my friends get in?" text="Wi-Fi only, or From anywhere through playit.gg. Oreyard checks it works.">
          <Reach />
        </Tile>
        <Tile index={3} title="A tap on the shoulder" text="A note when a friend joins, even while you're in the game.">
          <Joined />
        </Tile>
        <Tile index={4} className="lg:col-span-2" title="Never lose a build" text="A backup every time you stop. Bring any day back.">
          <Restore />
        </Tile>
        <Tile index={5} title="Gentle on your PC" text="You choose how much memory the world gets.">
          <Memory />
        </Tile>
      </div>
    </section>
  )
}
