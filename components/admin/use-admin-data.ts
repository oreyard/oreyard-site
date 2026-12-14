"use client"

import { useEffect, useState } from "react"

import { useSession } from "@/components/admin/session"
import { call } from "@/lib/admin/failure"

/** Why there are no numbers: the Worker's own word for it, or one of `call`'s (lib/admin/failure.ts). */
export type Failure = string

type Loaded<T> = { path: string; data?: T; error?: Failure }

/**
 * Asks the Worker for `path` once signed in, then again every `every` ms, and at once when the
 * device is back online. While a new path loads, the last numbers stay (`stale`), so the page never
 * jumps. A sign-in found over ends the session, so the panel says so instead.
 */
export function useAdminData<T>(path: string, every = 30_000) {
  const { session, expire } = useSession()
  const signedIn = session.state === "in"
  const [loaded, setLoaded] = useState<Loaded<T> | null>(null)
  // Bumped to ask again at once (after saving something).
  const [asked, setAsked] = useState(0)

  useEffect(() => {
    if (!signedIn) return
    const stop = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    const load = async () => {
      clearTimeout(timer)
      const answer = await call<T>(path, { signal: stop.signal }).catch(() => null)
      if (!answer || stop.signal.aborted) return
      if (answer.error === "signed-out") return expire()
      const { data, error } = answer
      if (data) setLoaded({ path, data })
      else setLoaded((last) => ({ path, data: last?.data, error }))
      timer = setTimeout(again, every)
    }
    // Not while the tab is hidden (D1's free plan counts the rows read): then as soon as it shows.
    const again = () => {
      if (!document.hidden) return load()
      document.addEventListener("visibilitychange", () => !stop.signal.aborted && load(), { once: true, signal: stop.signal })
    }
    window.addEventListener("online", () => load(), { signal: stop.signal })
    load()
    return () => {
      stop.abort()
      clearTimeout(timer)
    }
  }, [path, every, signedIn, asked, expire])

  return {
    data: loaded?.data,
    error: loaded?.path === path ? loaded.error : undefined,
    /** Numbers shown are for another range, or none yet. */
    stale: loaded?.path !== path,
    reload: () => setAsked((n) => n + 1),
  }
}
