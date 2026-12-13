"use client"

import { ChevronLeft, ChevronRight, CircleHelp, Trash2, UserRound } from "lucide-react"
import { useState } from "react"

import { World } from "@/components/site/world"
import { cn } from "@/lib/utils"

import { Btn, Card, Face, Field, Toggle } from "./bits"
import { OWNER, isMinecraftName, short } from "./data"
import { useCrowd } from "./home"
import { useApp } from "./store"

/** The top of every screen but Home: a strip of the land, with whoever is here. */
export function LandStrip() {
  const { state } = useApp()
  const crowd = useCrowd(false)
  const asleep = state.power === "off" || state.power === "starting"
  return (
    <div className="relative h-[clamp(150px,25cqh,200px)] shrink-0 overflow-hidden">
      {/* Taller than the strip and sunk below it, so the strip shows people and sky, not soil. */}
      <div className="absolute inset-x-0 top-0 -bottom-[clamp(60px,7cqw,110px)]">
        <World time={asleep ? "night" : "day"} src={`/art/themes/${state.theme}-${asleep ? "night" : "day"}.webp`} people={crowd} />
      </div>
      <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-b from-transparent to-[var(--ap-bg)]" />
    </div>
  )
}

/** A screen under the land strip. */
export function Screen({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className="flex h-full flex-col pt-[3.4rem] @[900px]/app:pt-0">
      <LandStrip />
      <div className={cn("min-h-0 flex-1 p-3", className)}>{children}</div>
    </div>
  )
}

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

/** What a friend sees in Minecraft, and what fixes it. Shortened from the app's own help. */
const SEES: [string, string][] = [
  ["Failed to verify", "They play without a bought Minecraft. Only worlds made with “Some use TLauncher” let them in."],
  ["Outdated client", "Their Minecraft is a different version. In the launcher, pick Minecraft 26.3."],
  ["Unknown host", "One wrong letter is enough. Paste the address again, exactly as you sent it."],
  ["Timed out", "They're not on your Wi-Fi. Turn on From anywhere, then send the new address."],
  ["Multiplayer is disabled", "A parent has to allow it, in their Xbox account's privacy settings."],
  ["Not on the list", "Add their exact Minecraft name here in Friends."],
]

function Profile({ name }: { name: string }) {
  const { state, admin, remove } = useApp()
  const friend = state.friends.find((f) => f.name === name)
  if (!friend) return null
  const most = Math.max(...friend.week, 0.1)
  return (
    <Card className="flex h-full min-h-0 flex-col overflow-hidden">
      <div className="relative h-[42%] min-h-[110px] shrink-0 overflow-hidden" style={{ backgroundColor: "var(--ap-bg)" }}>
        <World time="day" src={`/art/themes/${state.theme}-day.webp`} people={[{ name, x: -150 }]} className="scale-[1.6] origin-[51.6%_85%]" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[18px] font-semibold tracking-[-0.01em]">{short(name)}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[var(--ap-muted)]">
              <span className={cn("size-1.5 rounded-full", friend.here ? "bg-[#5fc655]" : "ring-1 ring-[var(--ap-muted)]")} />
              {friend.here ? `Here for ${friend.when === "Just came" ? "a moment" : friend.when}` : friend.when}
            </p>
          </div>
          {name !== OWNER && (
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-[12.5px]">
                Admin
                <Toggle on={!!friend.admin} onChange={(on) => admin(name, on)} label={`${name} is an admin`} />
              </label>
              <Btn kind="quiet" onClick={() => remove(name)}>
                <Trash2 />
                Remove
              </Btn>
            </div>
          )}
        </div>
        <div className="grid min-h-0 flex-1 gap-4 @[700px]/app:grid-cols-[10rem_1fr]">
          <dl className="flex flex-col gap-2 text-[12.5px]">
            {[
              ["This week", `${friend.week.reduce((a, b) => a + b, 0).toFixed(1).replace(".0", "")} h`],
              ["In all", friend.total],
              ["First came", friend.first],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-[var(--ap-muted)]">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="flex min-h-[90px] items-end gap-2" aria-label="Hours played each day this week" role="img">
            {friend.week.map((hours, i) => (
              <div key={WEEK[i]} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <div
                  className={cn("w-full max-w-7 rounded-t-[4px] transition-[height] duration-500", i === 6 ? "bg-[var(--ap-primary)]" : "bg-[var(--ap-primary)]/45")}
                  style={{ height: `${(hours / most) * 78}%`, minHeight: hours > 0 ? 3 : 0 }}
                />
                <span className="text-[10.5px] text-[var(--ap-muted)]">{WEEK[i]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  )
}

function CantJoin({ onBack }: { onBack: () => void }) {
  const [seen, setSeen] = useState<string | null>(null)
  const fix = SEES.find(([what]) => what === seen)?.[1]
  return (
    <Card className="flex h-full min-h-0 flex-col gap-3 overflow-auto p-4">
      <button type="button" onClick={onBack} className="flex items-center gap-1 self-start text-[12px] text-[var(--ap-muted)] hover:text-[var(--ap-fg)]">
        <ChevronLeft className="size-3.5" /> Back
      </button>
      <p className="text-[16px] font-semibold">What do they see?</p>
      <div className="flex flex-wrap gap-1.5">
        {SEES.map(([what]) => (
          <Btn key={what} kind={seen === what ? "primary" : "plain"} onClick={() => setSeen(what)}>
            {what}
          </Btn>
        ))}
      </div>
      {fix && (
        <p className="rounded-[10px] bg-[var(--ap-hover)] p-3 text-[13px] leading-relaxed [animation:page-in_0.3s_ease-out]">{fix}</p>
      )}
    </Card>
  )
}

/** Friends: who's on your list, who's here, and adding someone. */
export function FriendsPage() {
  const { state, add, letIn, select, note } = useApp()
  const [name, setName] = useState("")
  const [helping, setHelping] = useState(false)
  // You first, like the app.
  const here = state.friends.filter((f) => f.here).sort((a, b) => Number(b.name === OWNER) - Number(a.name === OWNER))
  const away = state.friends.filter((f) => !f.here)

  const row = (f: (typeof state.friends)[number]) => (
    <button
      key={f.name}
      type="button"
      onClick={() => {
        select(f.name)
        setHelping(false)
      }}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-[9px] px-2 py-1.5 text-left transition-colors hover:bg-[var(--ap-hover)]",
        state.selected === f.name && !helping && "bg-[var(--ap-hover)]",
      )}
    >
      <Face name={f.name} size={26} />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-[13px]">{short(f.name)}</span>
        {f.name === OWNER && <span className="text-[11px] text-[var(--ap-muted)]">{f.name}</span>}
      </span>
      <span className="shrink-0 text-[11.5px] text-[var(--ap-muted)]">{f.when}</span>
    </button>
  )

  return (
    <Screen className="grid gap-3 @[700px]/app:grid-cols-[minmax(230px,290px)_1fr]">
      <Card className="flex min-h-0 flex-col p-2">
        <form
          className="flex gap-1.5 p-1"
          onSubmit={(e) => {
            e.preventDefault()
            const n = name.trim()
            if (!isMinecraftName(n)) {
              note("A Minecraft name: 3 to 16 letters, digits or _")
              return
            }
            add(n)
            setName("")
            setHelping(false)
          }}
        >
          <div className="relative flex-1">
            <UserRound className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--ap-muted)]" />
            <Field value={name} onChange={(e) => setName(e.target.value)} placeholder="Minecraft name" aria-label="Friend's Minecraft name" maxLength={16} className="pl-8" />
          </div>
          <Btn type="submit">Add</Btn>
        </form>

        <div className="min-h-0 flex-1 overflow-auto px-1 pt-1">
          {state.gate.length > 0 && (
            <div className="mb-2 rounded-[10px] bg-[#ff7a70]/10 p-2 ring-1 ring-[#ff7a70]/25">
              <p className="mb-1 px-1 text-[11.5px] font-medium text-[#ff9a90]">At the gate</p>
              {state.gate.map((n) => (
                <div key={n} className="flex items-center gap-2.5 px-1 py-1">
                  <Face name={n} size={26} />
                  <span className="flex-1 text-[13px]">{n}</span>
                  <Btn kind="primary" className="h-7 px-2.5" onClick={() => letIn(n)}>
                    Let in
                  </Btn>
                </div>
              ))}
            </div>
          )}
          <p className="px-2 pt-1 pb-1 text-[11.5px] text-[var(--ap-muted)]">Here now</p>
          {here.length ? here.map(row) : <p className="px-2 pb-2 text-[12px] text-[var(--ap-muted)]">Nobody&apos;s here</p>}
          <p className="px-2 pt-3 pb-1 text-[11.5px] text-[var(--ap-muted)]">Away</p>
          {away.map(row)}
        </div>

        <button
          type="button"
          onClick={() => setHelping(true)}
          className="mt-1 flex items-center gap-2 rounded-[9px] border-t border-[var(--ap-line)] px-3 py-2.5 text-[12.5px] text-[var(--ap-muted)] hover:text-[var(--ap-fg)]"
        >
          <CircleHelp className="size-3.5" />
          Friend can&apos;t join?
          <ChevronRight className="ml-auto size-3.5" />
        </button>
      </Card>
      <div className="hidden min-h-0 @[700px]/app:block">{helping ? <CantJoin onBack={() => setHelping(false)} /> : <Profile name={state.selected} />}</div>
    </Screen>
  )
}
