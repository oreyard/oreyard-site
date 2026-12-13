"use client"

import { useEffect } from "react"

import { track } from "@/lib/analytics"

/** What a release file is, from its name: the only download detail worth comparing. */
function system(file: string) {
  if (file.endsWith("Setup.exe")) return "windows"
  if (file.endsWith(".AppImage")) return "linux"
  return "other"
}

/**
 * Counts, for the whole site, the two clicks that leave it: a download (a file from a GitHub release)
 * and any other link to another site. Where it was clicked is known already: Umami records the page.
 */
export function CountLinks() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      // Left and middle clicks (the middle one opens a new tab); not right clicks.
      if (event.button > 1) return
      const link = (event.target as Element | null)?.closest?.("a[href]")
      if (!(link instanceof HTMLAnchorElement)) return
      const url = new URL(link.href, location.href)
      if ((url.protocol !== "https:" && url.protocol !== "http:") || url.host === location.host) return
      const release = url.pathname.match(/\/releases\/download\/v?([^/]+)\/([^/]+)$/)
      if (release) {
        track("download", { system: system(release[2]), version: release[1] })
        return
      }
      // Only the site and the first two parts of the path, like github.com/oreyard/oreyard.
      const path = url.pathname.split("/").filter(Boolean).slice(0, 2).join("/")
      track("outbound", { to: path ? `${url.host}/${path}` : url.host })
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
