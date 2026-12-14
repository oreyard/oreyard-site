"use client"

import { useEffect, useState } from "react"

import { useSession } from "@/components/admin/session"

/** Why there are no numbers: the Worker's own word for it, or `offline` when nothing answered. */
export type Failure = string

type Loaded<T> = { path: string; data?: T; error?: Failure }

/**
 * Asks the Worker for `path` once signed in, then again every `every` ms. While a new path loads,
 * the last numbers stay (`stale`), so the page never jumps.
 */
export function useAdminData<T>(path: string, every = 30_000) {
  const { session } = useSession()
  const signedIn = session.state === "in"
  const [loaded, setLoaded] = useState<Loaded<T> | null>(null)
  // Bumped to ask again at once (after saving something).
  const [asked, setAsked] = useState(0)

  useEffect(() => {
    if (!signedIn) return
    const stop = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    const load = async () => {
      try {
        const answer = await fetch(path, { cache: "no-store", credentials: "same-origin", signal: stop.signal })
        const body = await answer.json().catch(() => null)
        if (answer.ok && body) setLoaded({ path, data: body as T })
        else setLoaded((last) => ({ path, data: last?.data, error: typeof body?.error === "string" ? body.error : `http-${answer.status}` }))
      } catch {
        if (stop.signal.aborted) return
        setLoaded((last) => ({ path, data: last?.data, error: "offline" }))
      }
      if (!stop.signal.aborted) timer = setTimeout(again, every)
    }
    // Not while the tab is hidden (D1's free plan counts the rows read): then as soon as it shows.
    const again = () => {
      if (!document.hidden) return load()
      document.addEventListener("visibilitychange", () => !stop.signal.aborted && load(), { once: true, signal: stop.signal })
    }
    load()
    return () => {
      stop.abort()
      clearTimeout(timer)
    }
  }, [path, every, signedIn, asked])

  return {
    data: loaded?.data,
    error: loaded?.path === path ? loaded.error : undefined,
    /** Numbers shown are for another range, or none yet. */
    stale: loaded?.path !== path,
    reload: () => setAsked((n) => n + 1),
  }
}
