"use client"

import { useEffect, useState, useSyncExternalStore } from "react"

import { cn } from "@/lib/utils"

/** Where this browser keeps its own number, so it is counted once and always sees the same number. */
const KEY = "oreyard.visitor"
const DIGITS = 6

/** The stored number never changes while the page is open: nothing to listen to. */
const never = () => () => {}

function kept() {
  try {
    const number = Number(localStorage.getItem(KEY))
    return number > 0 ? number : null
  } catch {
    return null
  }
}

/**
 * "You're visitor #N", like an old web page's hit counter. The first visit adds one to a single total on
 * the site's own server (worker/index.js) and keeps the answer in this browser; later visits only read it.
 */
export function VisitorNumber() {
  // On the server (the page is built ahead) there is no browser storage yet: nothing to show.
  const mine = useSyncExternalStore(never, kept, () => null)
  const [fresh, setFresh] = useState<number | null>(null)
  const number = mine ?? fresh

  useEffect(() => {
    if (kept()) return
    // Test browsers driven by a program aren't visitors.
    if (navigator.webdriver) return
    let live = true
    fetch("/m/visitor", { method: "POST" })
      .then((answer) => (answer.ok ? answer.json() : null))
      .then((answer: { number?: number; counted?: boolean } | null) => {
        if (!live || !answer?.number) return
        if (answer.counted) {
          try {
            localStorage.setItem(KEY, String(answer.number))
          } catch {}
        }
        setFresh(answer.number)
      })
      // No counter (the dev server, or offline): the line just stays hidden.
      .catch(() => {})
    return () => {
      live = false
    }
  }, [])

  const digits = String(number ?? 0).padStart(DIGITS, "0").split("")
  const firstReal = digits.length - String(number ?? 0).length
  return (
    <p
      className={cn(
        "mt-3 flex items-center gap-3 text-[13px] text-muted-foreground transition-opacity duration-700",
        number ? "opacity-100" : "opacity-0",
      )}
      aria-hidden={number ? undefined : true}
    >
      <span>You&apos;re visitor</span>
      <span className="sr-only">number {number?.toLocaleString("en")}</span>
      <span className="flex gap-[3px]" aria-hidden="true">
        {digits.map((digit, index) => (
          <span
            key={index}
            className={cn(
              "grid h-7 w-5 place-items-center rounded-[4px] bg-white/[0.05] font-pixel text-[15px] ring-1 ring-white/15 [box-shadow:inset_0_-10px_12px_rgb(0_0_0/0.4)]",
              index < firstReal ? "text-primary/30" : "text-primary",
            )}
          >
            {digit}
          </span>
        ))}
      </span>
    </p>
  )
}
