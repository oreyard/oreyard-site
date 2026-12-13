"use client"

import { CornerDownLeft, HardDrive, Moon, Play, ShieldCheck, Sun } from "lucide-react"
import { motion, useTransform, type MotionValue } from "motion/react"
import { useState } from "react"

import ClickSpark from "@/components/ClickSpark"
import { World, type Person } from "@/components/site/world"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

import { Btn, Face } from "./bits"
import { OWNER, PC_MEMORY, SPOTS, short } from "./data"
import { useApp } from "./store"
import { theme, themeVars } from "./theme"
import { useSpan } from "./window"

/** The people at the fire, each in their own place, like the app arranges them. */
export function useCrowd(labels: boolean): Person[] {
  const { state } = useApp()
  return state.friends
    .filter((f) => f.here)
    .slice(0, SPOTS.length)
    .map((f, i) => ({ name: f.name, x: SPOTS[i], label: labels ? short(f.name) : undefined }))
}

/** A speech bubble, in the app's colours. */
function Bubble({ text }: { text: string }) {
  return (
    <span className="max-w-[18em] truncate rounded-[8px] bg-[#fdfdf8] px-2.5 py-1.5 text-[12px] text-[#16201a] shadow-lg [animation:bubble-in_0.35s_cubic-bezier(.2,.9,.3,1.3)_both]">
      {text}
    </span>
  )
}

/** The box over your own head: type, Enter, and everyone sees it. */
function SayBox() {
  const { state, say } = useApp()
  const [text, setText] = useState("")
  const here = state.friends.filter((f) => f.here).map((f) => f.name)
  return (
    <form
      className="pointer-events-auto flex items-center gap-1 rounded-[9px] bg-[var(--ap-tag)] py-1 pr-1 pl-2.5 shadow-lg ring-1 ring-[var(--ap-line)] backdrop-blur-sm"
      onSubmit={(e) => {
        e.preventDefault()
        const line = text.trim()
        if (!line) return
        say(line.slice(0, 80), here)
        setText("")
      }}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Say something…"
        aria-label="Say something to everyone"
        maxLength={80}
        className="w-[clamp(8rem,16cqw,12rem)] bg-transparent text-[12px] text-[var(--ap-fg)] outline-none placeholder:text-[var(--ap-muted)]"
      />
      <button type="submit" aria-label="Send" className="flex size-5 items-center justify-center rounded-[5px] bg-[var(--ap-hover)] text-[var(--ap-muted)]">
        <CornerDownLeft className="size-3" />
      </button>
    </form>
  )
}

/** One of the buttons along the foot of Home, each opening a small panel. */
function Shelf({ label, icon, children }: { label: React.ReactNode; icon: React.ReactNode; children: React.ReactNode }) {
  const { state } = useApp()
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-9 shrink-0 items-center gap-2 rounded-[10px] bg-[var(--ap-glass)] px-3 text-[12.5px] text-[var(--ap-fg)] ring-1 ring-[var(--ap-line)] backdrop-blur-md transition-colors hover:bg-[var(--ap-pop)] data-[state=open]:bg-[var(--ap-pop)]"
        >
          {icon}
          {label}
          <span className="text-[var(--ap-muted)]">›</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        style={themeVars(theme(state.theme))}
        className="w-64 rounded-[12px] border-0 bg-[var(--ap-pop)] p-3 text-[12.5px] text-[var(--ap-fg)] ring-1 ring-[var(--ap-line)]"
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}

function Line({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="flex items-center gap-2 text-[var(--ap-muted)]">{left}</span>
      <span className="font-medium">{right}</span>
    </div>
  )
}

/**
 * Home: your world itself. While the hero builds the window, the land rises from where the hero
 * had it to fill the window, and the words and buttons come last.
 */
export function HomePage({ build, built }: { build: MotionValue<number>; built: boolean }) {
  const { state, start, tab } = useApp()
  const crowd = useCrowd(built)
  const sink = useSpan(build, 0, 0.6)
  const landTop = useTransform(sink, (v) => `${(1 - v) * 30}%`)
  const words = useSpan(build, 0.62, 0.95)
  const wordsY = useTransform(words, (v) => (1 - v) * 12)
  const t = theme(state.theme)
  const on = state.power === "on"
  const asleep = state.power === "off" || state.power === "starting"
  const others = state.friends.filter((f) => f.here && f.name !== OWNER)
  const came = state.friends.filter((f) => f.here || f.when === "just now" || f.when === "Just came")

  const over: Record<string, React.ReactNode> = {}
  if (built && on) {
    const bubble = state.bubble
    if (bubble && bubble.who !== OWNER) over[bubble.who] = <Bubble key={bubble.id} text={bubble.text} />
    over[OWNER] = (
      <span className="hidden flex-col items-center gap-1.5 @[560px]/app:flex">
        {bubble?.who === OWNER && <Bubble key={bubble.id} text={bubble.text} />}
        <SayBox />
      </span>
    )
  }

  const heading = on
    ? others.length === 0
      ? "Nobody's here yet"
      : others.length === 1
        ? "1 friend is here"
        : `${others.length} friends are here`
    : state.power === "off"
      ? "Your world is asleep"
      : state.power === "starting"
        ? "Waking up…"
        : "Going to sleep…"

  return (
    <div className="absolute inset-0" style={{ backgroundColor: asleep ? t.sky.night : t.sky.day }}>
      <motion.div style={{ top: landTop }} className="absolute inset-x-0 bottom-0">
        <ClickSpark sparkColor={["#ffd37a", "#ff9e45", "#ffefb8", "#f0703a"]} shape="dot" sparkCount={10} sparkRadius={34} sparkSize={5} gravity={0.6} duration={650}>
          <div className="absolute inset-0">
            <World
              time={asleep ? "night" : "day"}
              src={`/art/themes/${state.theme}-${asleep ? "night" : "day"}.webp`}
              people={crowd}
              over={over}
            />
          </div>
        </ClickSpark>
        {/* The land sinks into the window at its foot. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[var(--ap-bg)] opacity-70" />
      </motion.div>

      <motion.div
        style={{ opacity: words, y: wordsY }}
        className="pointer-events-none absolute inset-x-0 top-0 px-5 pt-[clamp(6.5rem,16cqh,7.5rem)] @[900px]/app:pt-[4.6rem]"
      >
        <h3 className="text-[clamp(1.4rem,3.4cqw,2.1rem)] leading-tight font-semibold tracking-[-0.02em] text-[var(--ap-fg)] [text-shadow:0_1px_12px_rgb(0_0_0/0.25)]">
          {heading}
        </h3>
        {state.power === "off" && (
          <div className="pointer-events-auto mt-3 flex flex-col items-start gap-4">
            <p className="flex items-center gap-2 text-[12.5px] text-[var(--ap-muted)]">
              <span className="flex -space-x-1">
                {came.slice(0, 3).map((f) => (
                  <Face key={f.name} name={f.name} size={18} />
                ))}
              </span>
              Last on just now
            </p>
            <Btn kind="primary" className="h-9 px-4" onClick={() => start(state.friends.filter((f) => f.when === "just now").map((f) => f.name))}>
              <Play className="fill-current" />
              Start
            </Btn>
          </div>
        )}
      </motion.div>

      {built && on && (
        <div className="absolute inset-x-3 bottom-[3.75rem] flex justify-center @[560px]/app:hidden">
          <SayBox />
        </div>
      )}
      <motion.div
        style={{ opacity: words }}
        className={cn("absolute inset-x-0 bottom-0 flex gap-2 overflow-x-auto p-3 [scrollbar-width:none]", !built && "pointer-events-none")}
      >
        {on ? (
          <Shelf
            label={`${came.length} came today`}
            icon={
              <span className="flex -space-x-1">
                {came.slice(0, 3).map((f) => (
                  <Face key={f.name} name={f.name} size={18} />
                ))}
              </span>
            }
          >
            <p className="mb-1.5 font-medium">Today</p>
            {came.map((f) => (
              <Line key={f.name} left={<><Face name={f.name} size={18} />{short(f.name)}</>} right={f.here ? "here" : f.when} />
            ))}
            <Btn kind="quiet" className="mt-1 w-full" onClick={() => tab("friends")}>
              All friends
            </Btn>
          </Shelf>
        ) : (
          <Shelf label="Last here just now" icon={<Moon className="size-3.5 text-[var(--ap-muted)]" />}>
            <p className="text-[var(--ap-muted)]">Everyone left when the world stopped. They&apos;ll be back when it starts.</p>
          </Shelf>
        )}
        <Shelf label="Day 2 · 82 h together" icon={<Sun className="size-3.5 text-[var(--ap-muted)]" />}>
          <Line left="In the game" right="Day 2" />
          <Line left="Played together" right="82 h" />
          <Line left="Most at once" right="5" />
          <Line left="World size" right={`${state.backups[0]?.size ?? 184} MB`} />
        </Shelf>
        {on ? (
          <Shelf label="This PC: smooth" icon={<span className="size-2 rounded-full bg-[#5fc655]" />}>
            <Line left="Memory for the world" right={`${state.memory} GB`} />
            <Line left="Free on this PC" right={`${PC_MEMORY - state.memory - 3} GB`} />
            <Line left="Ticks" right="20 a second" />
            <Btn kind="quiet" className="mt-1 w-full" onClick={() => tab("settings")}>
              <HardDrive />
              Change memory
            </Btn>
          </Shelf>
        ) : (
          <Shelf label="Backed up just now" icon={<ShieldCheck className="size-3.5 text-[var(--ap-primary)]" />}>
            <p className="text-[var(--ap-muted)]">A backup is made every time the world stops, if someone played.</p>
            <Btn kind="quiet" className="mt-2 w-full" onClick={() => tab("backups")}>
              See backups
            </Btn>
          </Shelf>
        )}
      </motion.div>
    </div>
  )
}
