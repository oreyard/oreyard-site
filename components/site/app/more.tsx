"use client"

import { ArrowUp, Bell, Folder, Globe, History, Loader2, Palette, Server, ShieldCheck, Swords, Wifi } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"

import { Btn, Card, Face, Field, Seg, Toggle } from "./bits"
import { ANYWHERE_ADDRESS, LAN_ADDRESS, OWNER, PC_MEMORY, WORLD, now, short } from "./data"
import { Screen } from "./friends"
import { useApp } from "./store"
import { THEMES } from "./theme"

/** Keeps a list scrolled to its newest line. */
function useFollow(length: number) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" })
  }, [length])
  return ref
}

/* ---------- Chat ---------- */

export function ChatPage() {
  const { state, say } = useApp()
  const [text, setText] = useState("")
  const list = useFollow(state.chat.length)
  const here = state.friends.filter((f) => f.here)
  return (
    <Screen className="grid gap-3 @[760px]/app:grid-cols-[1fr_190px]">
      <div className="flex min-h-0 flex-col">
        <div ref={list} className="min-h-0 flex-1 overflow-auto px-1 py-2">
          <div className="mx-auto flex max-w-[560px] flex-col gap-2.5">
            {state.chat.map((m) =>
              m.kind === "event" ? (
                <p key={m.id} className="flex items-center justify-center gap-1.5 text-[11.5px] text-[var(--ap-muted)]">
                  <Face name={m.who} size={14} />
                  <span className="font-medium text-[var(--ap-fg)]">{short(m.who)}</span> {m.text}
                  <span>{m.time}</span>
                </p>
              ) : m.who === OWNER ? (
                <div key={m.id} className="flex flex-col items-end gap-1 [animation:page-in_0.3s_ease-out]">
                  <span className="text-[10.5px] text-[var(--ap-muted)]">{m.time}</span>
                  <span className="max-w-[80%] rounded-[10px] bg-[var(--ap-primary)]/15 px-3 py-1.5 ring-1 ring-[var(--ap-primary)]/25">{m.text}</span>
                </div>
              ) : (
                <div key={m.id} className="flex items-end gap-2 [animation:page-in_0.3s_ease-out]">
                  <Face name={m.who} size={26} />
                  <div className="flex max-w-[80%] min-w-0 flex-col items-start gap-1">
                    <span className="text-[10.5px] text-[var(--ap-muted)]">
                      <span className="font-medium text-[var(--ap-fg)]">{short(m.who)}</span> {m.time}
                    </span>
                    <span className="rounded-[10px] bg-[var(--ap-card)] px-3 py-1.5 ring-1 ring-[var(--ap-line)]">{m.text}</span>
                  </div>
                </div>
              ),
            )}
          </div>
        </div>
        <form
          className="mx-auto flex w-full max-w-[560px] items-center gap-1.5 pt-2"
          onSubmit={(e) => {
            e.preventDefault()
            const line = text.trim()
            if (!line) return
            say(line.slice(0, 120), here.map((f) => f.name))
            setText("")
          }}
        >
          <Field
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={state.power === "on" ? "Message everyone" : "Start the world to talk"}
            disabled={state.power !== "on"}
            aria-label="Message everyone"
            maxLength={120}
            className="h-9"
          />
          <Btn kind="primary" type="submit" aria-label="Send" className="size-9 px-0" disabled={state.power !== "on"}>
            <ArrowUp />
          </Btn>
        </form>
      </div>
      <div className="hidden flex-col gap-2 @[760px]/app:flex">
        <p className="text-[11.5px] text-[var(--ap-muted)]">Here now</p>
        {here.length === 0 && <p className="text-[12px] text-[var(--ap-muted)]">Nobody</p>}
        {here.map((f) => (
          <div key={f.name} className="flex items-center gap-2">
            <Face name={f.name} size={26} />
            <span className="leading-tight">
              <span className="block text-[12.5px]">{short(f.name)}</span>
              <span className="text-[11px] text-[var(--ap-muted)]">{f.when}</span>
            </span>
          </div>
        ))}
      </div>
    </Screen>
  )
}

/* ---------- Backups ---------- */

export function BackupsPage() {
  const { state, backup, restore } = useApp()
  const [asking, setAsking] = useState<number | null>(null)
  const [after, setAfter] = useState<"played" | "always" | "never">("played")
  const [keep, setKeep] = useState<"week" | "two" | "month">("two")
  const days = 14
  const made = new Set([0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 13])
  const used = state.backups.reduce((sum, b) => sum + b.size, 0)
  return (
    <Screen className="flex flex-col gap-3">
      <Card className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
        <ShieldCheck className="size-6 text-[var(--ap-primary)]" />
        <div className="mr-auto leading-tight">
          <p className="text-[16px] font-semibold">Your world is safe</p>
          <p className="text-[12px] text-[var(--ap-muted)]">
            Backed up {state.backups[0]?.day === "Today" ? `today at ${state.backups[0].time}` : "yesterday"}
          </p>
        </div>
        <div className="hidden gap-[3px] @[700px]/app:flex" aria-label="Days with a backup, last two weeks" role="img">
          {Array.from({ length: days }, (_, i) => (
            <span key={i} className={cn("size-3 rounded-[3px]", made.has(i) || (i === days - 1 && state.backups[0]?.day === "Today") ? "bg-[var(--ap-primary)]" : "bg-[var(--ap-hover)]")} />
          ))}
        </div>
        <Btn kind="primary" onClick={backup} className="h-9 px-4">
          Back up now
        </Btn>
      </Card>
      <div className="grid min-h-0 flex-1 gap-3 @[760px]/app:grid-cols-[1fr_240px]">
        <Card className="min-h-0 overflow-auto p-1.5">
          {state.backups.map((b, i) => {
            const first = i === 0 || state.backups[i - 1].day !== b.day
            return (
              <div
                key={b.id}
                className={cn("flex items-center gap-3 rounded-[8px] px-2.5 py-2 hover:bg-[var(--ap-hover)]", i === 0 && b.day === "Today" && "[animation:page-in_0.35s_ease-out]")}
              >
                <span className="w-[4.5rem] shrink-0 text-[12.5px] font-medium @[480px]/app:w-20">{first ? b.day : ""}</span>
                <span className="w-11 shrink-0 font-mono text-[12px]">{b.time}</span>
                <span className="min-w-0 flex-1 truncate text-[12.5px] text-[var(--ap-muted)]">{b.why}</span>
                <span className="hidden text-[12px] text-[var(--ap-muted)] @[560px]/app:inline">{b.size} MB</span>
                {asking === b.id ? (
                  <span className="flex gap-1">
                    <Btn kind="primary" className="h-7 px-2.5" onClick={() => { restore(b.id); setAsking(null) }}>
                      Bring it back
                    </Btn>
                    <Btn kind="quiet" className="h-7 px-2" onClick={() => setAsking(null)}>
                      Cancel
                    </Btn>
                  </span>
                ) : (
                  <Btn kind="quiet" className="h-7 px-2" aria-label="Restore" onClick={() => setAsking(b.id)}>
                    <History />
                    {/* Only the icon on a phone, so the reason has room. */}
                    <span className="hidden @[480px]/app:inline">Restore</span>
                  </Btn>
                )}
              </div>
            )
          })}
        </Card>
        <div className="hidden flex-col gap-4 @[760px]/app:flex">
          <div className="flex flex-col gap-2">
            <p className="text-[12.5px] font-medium">Back up when it stops</p>
            <Seg label="Back up when it stops" value={after} onChange={setAfter} options={[["played", "If played"], ["always", "Always"], ["never", "Never"]]} />
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-[12.5px] font-medium">Keep for</p>
            <Seg label="Keep backups for" value={keep} onChange={setKeep} options={[["week", "1 week"], ["two", "2 weeks"], ["month", "1 month"]]} />
          </div>
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="font-medium">Space used</span>
            <span className="text-[var(--ap-muted)]">{(used / 1000).toFixed(1)} GB</span>
          </div>
        </div>
      </div>
    </Screen>
  )
}

/* ---------- Settings ---------- */

type Page = "look" | "game" | "anywhere" | "server" | "theme"
const MENU: [string, [Page, string, React.ComponentType<{ className?: string }>][]][] = [
  ["This world", [["look", "Look", Palette], ["game", "Game", Swords], ["anywhere", "From anywhere", Globe], ["server", "Server", Server]]],
  ["Oreyard", [["theme", "Theme", Palette]]],
]

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ap-line)] py-3 last:border-0">
      <span className="text-[13px]">{label}</span>
      <div className="flex max-w-full min-w-0 items-center gap-2">{children}</div>
    </div>
  )
}

export function SettingsPage() {
  const { state, page, title, theme, memory, anywhere, wifiOnly, note } = useApp()
  const [difficulty, setDifficulty] = useState<"peaceful" | "easy" | "normal" | "hard">("normal")
  const [mode, setMode] = useState<"survival" | "creative" | "adventure">("survival")
  const [pvp, setPvp] = useState(true)
  const [notify, setNotify] = useState(true)
  return (
    // Narrow: the menu is one row you can swipe (it fades at the edge), the page below it.
    <Screen className="grid grid-rows-[auto_minmax(0,1fr)] gap-4 @[700px]/app:grid-cols-[170px_1fr] @[700px]/app:grid-rows-[minmax(0,1fr)]">
      <nav
        aria-label="Settings"
        className="flex items-center gap-1 overflow-x-auto [mask-image:linear-gradient(to_right,black_80%,transparent)] [scrollbar-width:none] @[700px]/app:flex-col @[700px]/app:items-stretch @[700px]/app:overflow-visible @[700px]/app:[mask-image:none]"
      >
        {MENU.map(([group, items]) => (
          <div key={group} className="contents @[700px]/app:mb-3 @[700px]/app:flex @[700px]/app:flex-col @[700px]/app:gap-0.5">
            <p className="hidden px-2 pb-1 text-[11px] text-[var(--ap-muted)] @[700px]/app:block">{group}</p>
            {items.map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => page(id)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-[12.5px] transition-colors hover:bg-[var(--ap-hover)]",
                  state.page === id ? "bg-[var(--ap-hover)] text-[var(--ap-fg)]" : "text-[var(--ap-muted)]",
                )}
              >
                <Icon className="size-3.5" />
                {label}
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div key={state.page} className="min-h-0 max-w-[520px] overflow-auto [animation:page-in_0.3s_ease-out]">
        {state.page === "look" && (
          <>
            <p className="mb-2 text-[18px] font-semibold">Look</p>
            <Row label="Name">
              <Field value={state.title} onChange={(e) => title(e.target.value.slice(0, 32))} aria-label="World name" className="w-52 max-w-full" />
            </Row>
            <Row label="Message">
              <span className="font-mono text-[12px] text-[var(--ap-muted)]">{state.title || WORLD.title}</span>
            </Row>
          </>
        )}
        {state.page === "game" && (
          <>
            <p className="mb-2 text-[18px] font-semibold">Game</p>
            <Row label="Difficulty">
              <Seg label="Difficulty" value={difficulty} onChange={setDifficulty} className="w-72 max-w-full" options={[["peaceful", "Peaceful"], ["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]]} />
            </Row>
            <Row label="Game mode for new friends">
              <Seg label="Game mode for new friends" value={mode} onChange={setMode} className="w-64 max-w-full" options={[["survival", "Survival"], ["creative", "Creative"], ["adventure", "Adventure"]]} />
            </Row>
            <Row label="Friends can hurt each other">
              <Toggle on={pvp} onChange={setPvp} label="Friends can hurt each other" />
            </Row>
          </>
        )}
        {state.page === "anywhere" && (
          <>
            <p className="mb-2 text-[18px] font-semibold">From anywhere</p>
            <p className="mb-3 text-[12.5px] leading-relaxed text-[var(--ap-muted)]">Friends on other networks join through playit.gg. You approve it once.</p>
            {state.reach === "wifi" && (
              <Row label="Friends on your Wi-Fi only">
                <Btn kind="primary" onClick={anywhere}>
                  <Globe />
                  Connect playit.gg
                </Btn>
              </Row>
            )}
            {state.reach === "approving" && (
              <Row label="Approve it in your browser">
                <Loader2 className="size-4 animate-spin text-[var(--ap-muted)]" />
              </Row>
            )}
            {state.reach === "anywhere" && (
              <>
                <Row label="Connected">
                  <span className="size-2 rounded-full bg-[#5fc655]" />
                </Row>
                <Row label="Address">
                  <span className="font-mono text-[12px]">{ANYWHERE_ADDRESS}</span>
                </Row>
                <Row label="On your Wi-Fi">
                  <span className="font-mono text-[12px] text-[var(--ap-muted)]">{LAN_ADDRESS}</span>
                </Row>
                <Row label="">
                  <Btn kind="quiet" onClick={wifiOnly}>
                    <Wifi />
                    Disconnect
                  </Btn>
                </Row>
              </>
            )}
          </>
        )}
        {state.page === "server" && (
          <>
            <p className="mb-2 text-[18px] font-semibold">Server</p>
            <div className="border-b border-[var(--ap-line)] py-3">
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-[13px]">Memory</span>
                <span className="text-[13px]">
                  <span className="font-semibold">{state.memory} GB</span>
                  <span className="text-[var(--ap-muted)]"> of {PC_MEMORY} GB on this PC</span>
                </span>
              </div>
              <Slider value={[state.memory]} min={1} max={12} step={1} onValueChange={([v]) => memory(v)} aria-label="Memory for the world" />
              <p className="mt-2 text-[11.5px] text-[var(--ap-muted)]">{state.memory < 3 ? "A little tight for more than a few friends." : state.memory > 8 ? "Plenty. Leave some for the rest of the PC." : "Comfortable for a group of friends."}</p>
            </div>
            <Row label="Type">
              <span className="text-[var(--ap-muted)]">Paper {WORLD.version}</span>
            </Row>
            <Row label="Server folder">
              <Btn kind="quiet" onClick={() => note("In the app, this opens the folder")}>
                <Folder />
                Open
              </Btn>
            </Row>
          </>
        )}
        {state.page === "theme" && (
          <>
            <p className="mb-3 text-[18px] font-semibold">Theme</p>
            <div className="grid grid-cols-2 gap-2 @[560px]/app:grid-cols-3">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => theme(t.id)}
                  aria-pressed={state.theme === t.id}
                  className={cn(
                    "overflow-hidden rounded-[10px] text-left ring-1 transition-shadow",
                    state.theme === t.id ? "ring-2 ring-[var(--ap-primary)]" : "ring-[var(--ap-line)] hover:ring-[var(--ap-muted)]",
                  )}
                >
                  <span className="pixelated block h-16 bg-cover bg-[position:50%_75%]" style={{ backgroundImage: `url(/art/themes/${t.id}-day.webp)` }} />
                  <span className="flex items-center gap-2 px-2.5 py-2 text-[12.5px]" style={{ backgroundColor: t.card, color: t.foreground }}>
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: t.primary }} />
                    {t.name}
                  </span>
                </button>
              ))}
            </div>
            <Row label="Notifications">
              <Bell className="size-3.5 text-[var(--ap-muted)]" />
              <Toggle on={notify} onChange={setNotify} label="Show notifications" />
            </Row>
          </>
        )}
      </div>
    </Screen>
  )
}

/* ---------- Console ---------- */

/** What the server says to a few commands, the way a Minecraft server says it. */
function answer(command: string, here: string[]): string[] {
  const [word, ...rest] = command.trim().split(/\s+/)
  const arg = rest.join(" ")
  switch (word?.toLowerCase().replace(/^\//, "")) {
    case "list":
      return [`There are ${here.length} of a max of 20 players online: ${here.join(", ")}`]
    case "say":
      return arg ? [`[Server] ${arg}`] : ["Usage: /say <message>"]
    case "op":
      return arg ? [`Made ${arg} a server operator`] : ["Usage: /op <player>"]
    case "time":
      return ["Set the time to 1000"]
    case "weather":
      return ["Set the weather to clear"]
    case "seed":
      return ["Seed: [4815162342]"]
    case "help":
      return ["Try: list, say <message>, op <player>, time set day, weather clear, seed"]
    default:
      return [`Unknown or incomplete command. Try "help".`]
  }
}

export function ConsolePage() {
  const { state, line } = useApp()
  const [text, setText] = useState("")
  const log = useFollow(state.console.length)
  const here = state.friends.filter((f) => f.here).map((f) => f.name)
  return (
    <Screen className="flex flex-col gap-2">
      <div ref={log} className="min-h-0 flex-1 overflow-auto rounded-[10px] bg-black/40 p-3 font-mono text-[11.5px] leading-[1.7] text-[#c9d3cc] ring-1 ring-[var(--ap-line)]">
        {state.console.map((l, i) => (
          <p key={i} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
            {l}
          </p>
        ))}
      </div>
      <form
        className="flex gap-1.5"
        onSubmit={(e) => {
          e.preventDefault()
          const command = text.trim()
          if (!command) return
          setText("")
          if (state.power !== "on") {
            line("The world is off. Start it first.")
            return
          }
          line(`> ${command}`)
          answer(command, here).forEach((l) => line(`[${now()}:00 INFO]: ${l}`))
        }}
      >
        <Field value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a command, like list" aria-label="Server command" className="h-9 font-mono" />
        <Btn type="submit" className="h-9">
          Send
        </Btn>
      </form>
    </Screen>
  )
}
