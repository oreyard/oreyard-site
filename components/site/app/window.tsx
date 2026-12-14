"use client"

import { Check, Copy, Globe, Loader2, Plus, Square, Users, Wifi } from "lucide-react"
import { motion, useMotionValue, useTransform, type MotionValue } from "motion/react"
import { useState } from "react"

import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

import { Btn, Face } from "./bits"
import { ANYWHERE_ADDRESS, LAN_ADDRESS, OWNER, WORLD } from "./data"
import { BackupsPage, ChatPage, ConsolePage, FriendsPage, HomePage, SettingsPage } from "./pages"
import { useApp, type Tab } from "./store"
import { theme, themeVars } from "./theme"

const TABS: [Tab, string][] = [
  ["home", "Home"],
  ["friends", "Friends"],
  ["chat", "Chat"],
  ["backups", "Backups"],
  ["settings", "Settings"],
  ["console", "Console"],
]

/** 0 → 1 while `from` → `to`, held at the ends. */
export function useSpan(value: MotionValue<number>, from: number, to: number) {
  return useTransform(value, [from, to], [0, 1], { clamp: true })
}

/** A small picture of the world: its land, cut round the fire. */
function WorldIcon({ size = 30 }: { size?: number }) {
  const { state } = useApp()
  const off = state.power === "off"
  return (
    <span
      className="pixelated block shrink-0 overflow-hidden rounded-[8px] bg-cover ring-1 ring-black/20"
      style={{
        width: size,
        height: size,
        backgroundImage: `url(/art/themes/${state.theme}-${off ? "night" : "day"}.webp)`,
        backgroundSize: "auto 260%",
        backgroundPosition: "51.6% 72%",
      }}
    />
  )
}

function Status() {
  const { state } = useApp()
  const text =
    state.power === "on" ? `On for 1 min · ${WORLD.version}` : state.power === "off" ? `Off · ${WORLD.version}` : state.power === "starting" ? "Starting…" : "Stopping…"
  return (
    <span className="flex items-center gap-1.5 text-[11.5px] text-[var(--ap-muted)]">
      <span
        className={cn(
          "size-1.5 rounded-full",
          state.power === "on" ? "bg-[#5fc655]" : state.power === "off" ? "ring-1 ring-[var(--ap-muted)]" : "animate-pulse bg-[#f2b84b]",
        )}
      />
      {text}
    </span>
  )
}

/** Who can reach the world: the Wi-Fi only, or everyone through playit.gg. */
function Reach() {
  const { state, anywhere, tab, page } = useApp()
  if (state.reach === "approving") {
    return (
      <span className="flex h-8 items-center gap-2 rounded-[8px] px-2.5 text-[12px] text-[var(--ap-muted)]">
        <Loader2 className="size-3.5 animate-spin" />
        <span className="sr-only @[560px]/app:not-sr-only">Approve on playit.gg</span>
      </span>
    )
  }
  const far = state.reach === "anywhere"
  return (
    <button
      type="button"
      onClick={() => {
        if (far) {
          tab("settings")
          page("anywhere")
        } else anywhere()
      }}
      className="flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[12px] text-[var(--ap-muted)] transition-colors hover:bg-[var(--ap-hover)] hover:text-[var(--ap-fg)]"
    >
      {far ? <Globe className="size-3.5 text-[var(--ap-primary)]" /> : <Wifi className="size-3.5" />}
      <span className="sr-only @[560px]/app:not-sr-only">{far ? "From anywhere" : "Your Wi-Fi only"}</span>
    </button>
  )
}

function CopyAddress() {
  const { state, note } = useApp()
  const [copied, setCopied] = useState(false)
  const address = state.reach === "anywhere" ? ANYWHERE_ADDRESS : LAN_ADDRESS
  return (
    <Btn
      kind="primary"
      onClick={async () => {
        await navigator.clipboard?.writeText(address).catch(() => {})
        setCopied(true)
        note(`Copied ${address}`)
        window.setTimeout(() => setCopied(false), 1600)
      }}
    >
      {copied ? <Check /> : <Copy />}
      Copy
    </Btn>
  )
}

/** Like the app's Invite: a short message with the address and a link to the invite page. */
function CopyInvite() {
  const { state, note } = useApp()
  const [copied, setCopied] = useState(false)
  const address = state.reach === "anywhere" ? ANYWHERE_ADDRESS : LAN_ADDRESS
  const values = new URLSearchParams({
    address,
    world: state.title,
    version: WORLD.version,
    type: "paper",
    from: OWNER,
    account: "any",
  })
  // URLSearchParams writes spaces as "+"; the app writes "%20", which reads better in a chat.
  const link = `${site.url}/invite#${values.toString().replaceAll("+", "%20")}`
  const message = [
    `Come play Minecraft with me on ${state.title}!`,
    `Address: ${address}`,
    `Version: Java Edition ${WORLD.version} (Paper server)`,
    `How to join: ${link}`,
  ].join("\n")
  return (
    <Btn
      data-track="demo-invite"
      aria-label="Invite"
      onClick={async () => {
        await navigator.clipboard?.writeText(message).catch(() => {})
        setCopied(true)
        note("Copied an invite")
        window.setTimeout(() => setCopied(false), 1600)
      }}
      className="px-2 @[560px]/app:px-3"
    >
      {copied ? <Check /> : <Users />}
      <span className="sr-only @[560px]/app:not-sr-only">Invite</span>
    </Btn>
  )
}

/** The app's floating message, at the foot of the window. */
function Note() {
  const { state } = useApp()
  if (!state.note) return null
  return (
    <div
      key={state.note.id}
      role="status"
      className="pointer-events-none absolute bottom-16 left-1/2 z-30 rounded-full bg-[var(--ap-pop)] px-4 py-2 text-[12.5px] font-medium whitespace-nowrap text-[var(--ap-fg)] shadow-xl ring-1 ring-[var(--ap-line)] [animation:note_2.6s_ease_both]"
    >
      {state.note.text}
    </div>
  )
}

/**
 * The whole window. `build` goes from 0 (only the land, filling the screen) to 1 (the app, built
 * round it); the hero drives it as you scroll. Without it, the window is simply built.
 */
export function OreyardWindow({ build, ready = true }: { build?: MotionValue<number>; ready?: boolean }) {
  const { state, tab, stop } = useApp()
  const still = useMotionValue(1)
  const b = build ?? still
  const t = theme(state.theme)

  const rail = useSpan(b, 0.3, 0.75)
  const sidebar = useTransform(rail, (v) => `${v * 56}px`)
  const pad = useTransform(rail, (v) => `${v * 8}px`)
  const panelRadius = useTransform(rail, (v) => `${v * 12}px`)
  const head = useSpan(b, 0.5, 0.85)
  const headY = useTransform(head, (v) => (1 - v) * -14)

  return (
    <div
      className="@container/app flex size-full text-[13px] text-[var(--ap-fg)] transition-[background-color,color] duration-500"
      style={{ ...themeVars(t), backgroundColor: "var(--ap-rail)" }}
    >
      {/* The rail on the left: Oreyard, your worlds, a new one, and you. */}
      <motion.aside
        style={{ width: sidebar, opacity: rail }}
        inert={!ready}
        className="hidden shrink-0 flex-col items-center gap-3 overflow-hidden py-3 @[640px]/app:flex"
        aria-label="Worlds"
      >
        <img src="/logo.svg" alt="" width={22} height={22} className="mt-1 mb-1.5" />
        <span className="relative rounded-[10px] p-[2px] ring-2 ring-[var(--ap-fg)]">
          <WorldIcon size={34} />
          <span
            className={cn(
              "absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-[var(--ap-rail)]",
              state.power === "off" ? "bg-[var(--ap-muted)]" : "bg-[#5fc655]",
            )}
          />
        </span>
        <span className="flex size-9 items-center justify-center rounded-[10px] text-[var(--ap-muted)] ring-1 ring-[var(--ap-line)] ring-dashed">
          <Plus className="size-4" />
        </span>
        <span className="mt-auto">
          <Face name={OWNER} size={30} />
        </span>
      </motion.aside>

      <motion.div style={{ padding: pad }} className="relative min-w-0 flex-1">
        <motion.div
          style={{ borderRadius: panelRadius }}
          className="relative isolate h-full overflow-hidden bg-[var(--ap-bg)] ring-[var(--ap-line)] transition-colors duration-500"
        >
          {state.tab === "home" ? (
            <HomePage build={b} built={ready} />
          ) : (
            <div key={state.tab} className="h-full [animation:page-in_0.35s_ease-out]">
              {state.tab === "friends" && <FriendsPage />}
              {state.tab === "chat" && <ChatPage />}
              {state.tab === "backups" && <BackupsPage />}
              {state.tab === "settings" && <SettingsPage />}
              {state.tab === "console" && <ConsolePage />}
            </div>
          )}

          {/* The bar along the top: the world, its tabs, and how to share it. */}
          <motion.header
            inert={!ready}
            style={{ opacity: head, y: headY }}
            className="absolute inset-x-0 top-0 z-20 flex flex-wrap items-center gap-x-3 gap-y-2 p-2.5 @[900px]/app:flex-nowrap"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[10px] py-1 pr-2 pl-1 @[900px]/app:flex-none">
              <WorldIcon />
              <div className="min-w-0 leading-tight">
                <p className="truncate text-[14px] font-semibold tracking-[-0.01em]">{state.title || WORLD.title}</p>
                <Status />
              </div>
            </div>
            <nav
              aria-label="Pages"
              className="order-3 flex w-full gap-0.5 overflow-x-auto rounded-[10px] bg-[var(--ap-glass)] p-1 ring-1 ring-[var(--ap-line)] backdrop-blur-md [scrollbar-width:none] @[900px]/app:order-none @[900px]/app:w-auto"
            >
              {TABS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => tab(id)}
                  aria-current={state.tab === id ? "page" : undefined}
                  className={cn(
                    // On a phone all six share the row (none hidden off the edge); wider, each its own size.
                    "h-7 min-w-0 flex-1 rounded-[7px] px-1 text-[12px] transition-colors @[520px]/app:flex-none @[520px]/app:shrink-0 @[520px]/app:px-2.5 @[520px]/app:text-[12.5px]",
                    state.tab === id ? "bg-[var(--ap-hover)] font-medium text-[var(--ap-fg)] ring-1 ring-[var(--ap-line)]" : "text-[var(--ap-muted)] hover:text-[var(--ap-fg)]",
                  )}
                >
                  {label}
                </button>
              ))}
            </nav>
            <div className="ml-auto flex shrink-0 items-center gap-1.5">
              {state.power === "on" && (
                <div className="flex items-center gap-1 rounded-[10px] bg-[var(--ap-glass)] p-1 ring-1 ring-[var(--ap-line)] backdrop-blur-md">
                  <Reach />
                  <CopyAddress />
                  <CopyInvite />
                </div>
              )}
              {state.power === "on" && (
                <button
                  type="button"
                  aria-label="Stop the world"
                  title="Stop"
                  onClick={stop}
                  className="flex size-10 items-center justify-center rounded-[10px] bg-[var(--ap-glass)] ring-1 ring-[var(--ap-line)] backdrop-blur-md transition-colors hover:bg-[var(--ap-pop)]"
                >
                  <Square className="size-3 fill-current" />
                </button>
              )}
            </div>
          </motion.header>
          <Note />
        </motion.div>
      </motion.div>
    </div>
  )
}
