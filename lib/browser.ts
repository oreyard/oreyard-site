"use client"

import { useSyncExternalStore } from "react"

export type Os = "windows" | "linux" | "mac" | "other"

function read(): Os {
  const agent = navigator.userAgent.toLowerCase()
  if (agent.includes("windows")) return "windows"
  if (agent.includes("linux") && !agent.includes("android")) return "linux"
  // An iPad says "Macintosh" too, but it has a touch screen; iPhones say "like Mac OS X".
  if (agent.includes("macintosh") && !agent.includes("iphone") && navigator.maxTouchPoints <= 1) return "mac"
  return "other"
}

/** Which system the visitor is on. "other" before the page has loaded, and for phones and tablets. */
export function useOs(): Os {
  return useSyncExternalStore(
    () => () => {},
    read,
    () => "other",
  )
}

/** True when the visitor has asked their system for less motion. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (changed) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)")
      query.addEventListener("change", changed)
      return () => query.removeEventListener("change", changed)
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  )
}
