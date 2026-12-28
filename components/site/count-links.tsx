"use client"

import { useEffect } from "react"

import { track } from "@/lib/analytics"

/** What a release file is, from its name: the only download detail worth comparing. */
function system(file: string) {
  if (file.endsWith("Setup.exe")) return "windows"
  if (file.endsWith(".AppImage") || file.endsWith(".deb") || file.endsWith(".rpm")) return "linux"
  if (file.endsWith(".dmg")) return "mac"
  return "other"
}

/** Which Linux file, since 0.1.10 has three; and the Mac's .dmg, from 0.1.11. */
function kind(file: string) {
  const end = file.match(/\.(AppImage|deb|rpm|dmg)$/)
  return end ? end[1].toLowerCase() : undefined
}

/**
 * Counts clicks for the whole site, one event per click:
 * - `download`: a file from a GitHub release;
 * - `outbound`: any other link to another site;
 * - `click`: a named button or link inside the site.
 * A click is named by the nearest `data-track` attribute ("hero-github"); links in the top bar and the footer
 * are named by where they go ("nav /learn", "footer /privacy"). The name rides along on downloads and
 * outbound links too, so "which GitHub button" is answered. Where it was clicked is known already: Umami
 * records the page.
 */
export function CountLinks() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      // Left and middle clicks (the middle one opens a new tab); not right clicks.
      if (event.button > 1) return
      const target = event.target as Element | null
      const control = target?.closest?.("a[href], button, [role=button], [data-track]")
      if (!control) return
      const link = control.closest("a[href]")
      const area = control.closest("header") ? "nav" : control.closest("footer") ? "footer" : null
      let button = control.closest("[data-track]")?.getAttribute("data-track") || null

      if (!(link instanceof HTMLAnchorElement)) {
        if (button) track("click", { button })
        return
      }
      const url = new URL(link.href, location.href)
      if (url.protocol !== "https:" && url.protocol !== "http:") return
      const inside = url.host === location.host
      if (!button && area) button = `${area} ${inside ? url.pathname : url.host}`
      const named: Record<string, string> = button ? { button } : {}

      if (inside) {
        if (button) track("click", { button })
        return
      }
      const release = url.pathname.match(/\/releases\/download\/v?([^/]+)\/([^/]+)$/)
      if (release) {
        const file = kind(release[2])
        track("download", { system: system(release[2]), version: release[1], ...(file ? { file } : {}), ...named })
        return
      }
      // Only the site and the first two parts of the path, like github.com/oreyard/oreyard.
      const path = url.pathname.split("/").filter(Boolean).slice(0, 2).join("/")
      track("outbound", { to: path ? `${url.host}/${path}` : url.host, ...named })
    }
    document.addEventListener("click", onClick, { capture: true })
    document.addEventListener("auxclick", onClick, { capture: true })
    return () => {
      document.removeEventListener("click", onClick, { capture: true })
      document.removeEventListener("auxclick", onClick, { capture: true })
    }
  }, [])
  return null
}
