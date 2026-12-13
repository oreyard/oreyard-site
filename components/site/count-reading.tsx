"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"

import { track } from "@/lib/analytics"

const MARKS = [25, 50, 75, 100]

/** How far down each page people read: a `scroll` event at 25, 50, 75 and 100 percent, once each per visit to a page. */
export function CountReading() {
  const path = usePathname()
  useEffect(() => {
    const reached = new Set<number>()
    let frame = 0
    const check = () => {
      frame = 0
      const room = document.documentElement.scrollHeight - window.innerHeight
      // A page that fits on the screen has nothing to read further down.
      if (room < 200) return
      const depth = (window.scrollY / room) * 100
      for (const mark of MARKS) {
        if (depth < mark - 2 || reached.has(mark)) continue
        reached.add(mark)
        track("scroll", { depth: mark })
      }
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      cancelAnimationFrame(frame)
    }
  }, [path])
  return null
}

/** A visit to a page that doesn't exist; the address it was at comes with the event, so broken links show up. */
export function CountMissing() {
  useEffect(() => {
    // The tracker loads after the page; try again until it is there, for a few seconds at most.
    let tries = 0
    const timer = setInterval(() => {
      if (window.umami || ++tries > 20) {
        clearInterval(timer)
        track("not-found")
      }
    }, 250)
    return () => clearInterval(timer)
  }, [])
  return null
}
