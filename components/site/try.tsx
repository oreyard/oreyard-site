"use client"

import { Check } from "lucide-react"
import { useEffect, useRef } from "react"

import RubberSegment from "@/components/RubberSegment"
import { useApp, type Tab, type Task } from "@/components/site/app/store"
import { THEMES, type ThemeId } from "@/components/site/app/theme"
import { track } from "@/lib/analytics"
import { cn } from "@/lib/utils"

/** Things to do in the copy of the app; each one ticks itself once you've done it. */
const TASKS: { id: Task; text: string; tab: Tab; page?: "anywhere" }[] = [
  { id: "chat", text: "Say hi round the fire", tab: "home" },
  { id: "friend", text: "Add a friend, or let Noor in", tab: "friends" },
  { id: "backup", text: "Make a backup", tab: "backups" },
  { id: "anywhere", text: "Open it to friends far away", tab: "settings", page: "anywhere" },
  { id: "stop", text: "Put the world to sleep", tab: "home" },
]

/** Brings the window into view, if it's scrolled away. */
function showWindow() {
  const top = document.getElementById("top")
  if (!top) return
  const end = top.offsetTop + top.offsetHeight - window.innerHeight
  if (Math.abs(window.scrollY - end) > 40) window.scrollTo({ top: end, behavior: "smooth" })
}

/**
 * Counts each task the first time it ticks, and the moment all of them have: does the copy of the app
 * make people want the real one? Rendered once, beside the store (the task row itself shows up to three times).
 */
export function CountTasks() {
  const { state } = useApp()
  const counted = useRef<Task[]>([])
  useEffect(() => {
    const fresh = state.done.filter((task) => !counted.current.includes(task))
    if (!fresh.length) return
    counted.current = [...counted.current, ...fresh]
    for (const task of fresh) track("demo-task", { task })
    if (TASKS.every((t) => counted.current.includes(t.id))) track("demo-done")
  }, [state.done])
  return null
}

/** A few things to try in the copy of the app; each ticks itself once done. */
export function TryTasks({ className, inline }: { className?: string; inline?: boolean }) {
  const { state, tab, page } = useApp()
  const left = TASKS.filter((t) => !state.done.includes(t.id)).length
  return (
    <div className={cn("flex flex-col items-center gap-2.5", inline && "flex-row justify-center gap-4", className)}>
      <p className="shrink-0 font-pixel text-[11px] tracking-[0.16em] text-foreground/50" aria-live="polite">
        {left === 0 ? "ALL DONE. IT'S THIS EASY." : `TRY · ${TASKS.length - left}/${TASKS.length}`}
      </p>
      <ul className="flex flex-wrap justify-center gap-1.5">
        {TASKS.map((t) => {
          const done = state.done.includes(t.id)
          return (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => {
                  tab(t.tab)
                  if (t.page) page(t.page)
                  showWindow()
                }}
                className={cn(
                  "flex h-8 items-center gap-2 rounded-full px-3 text-[13px] ring-1 transition-colors",
                  done ? "bg-primary/12 text-primary ring-primary/30" : "text-foreground/75 ring-white/12 hover:bg-white/[0.06] hover:text-foreground",
                )}
              >
                <span className={cn("flex size-4 items-center justify-center rounded-full ring-1 transition-colors", done ? "bg-primary text-primary-foreground ring-primary" : "ring-white/25")}>
                  {done && <Check className="size-3" strokeWidth={3} />}
                </span>
                {t.text}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** The app's five themes. Each repaints the whole window, its land too. */
export function ThemePick({ className }: { className?: string }) {
  const { state, theme } = useApp()
  return (
    <div className={cn("flex flex-col items-center gap-2.5 md:items-end", className)}>
      <p className="font-pixel text-[11px] tracking-[0.16em] text-foreground/50">MAKE IT YOURS</p>
      <RubberSegment
        aria-label="Theme"
        items={THEMES.map((t) => ({
          value: t.id,
          label: <span className="hidden sm:inline">{t.name}</span>,
          icon: <span className="size-2.5 rounded-full ring-1 ring-white/25" style={{ backgroundColor: t.primary }} />,
        }))}
        value={state.theme}
        onChange={(v) => theme(v as ThemeId)}
        size="sm"
        trackColor="rgb(255 255 255 / 0.06)"
        thumbColor="rgb(255 255 255 / 0.14)"
        textColor="#9aa59f"
        activeTextColor="#f2f5f2"
      />
    </div>
  )
}
