"use client"

import { createContext, useCallback, useContext, useEffect, useState } from "react"

/**
 * Who is using the panel, as the Worker sees it (worker/access.js).
 * - `offline`: no Worker answered, as with `npm run dev`. The pages still show, with no numbers.
 */
export type Session =
  | { state: "loading" }
  | { state: "in"; email: string }
  | { state: "out"; reason: "signed-out" | "not-allowed" | "not-set-up" | "error" | "offline" }

const SessionContext = createContext<{ session: Session; retry: () => void; expire: () => void }>({
  session: { state: "loading" },
  retry: () => {},
  expire: () => {},
})

async function check(): Promise<Session> {
  let answer: Response
  try {
    answer = await fetch("/admin/api/me", { cache: "no-store", credentials: "same-origin" })
  } catch {
    return { state: "out", reason: "offline" }
  }
  const body = await answer.json().catch(() => null)
  if (answer.ok && typeof body?.email === "string") return { state: "in", email: body.email }
  if (answer.status === 401) return { state: "out", reason: "signed-out" }
  if (answer.status === 403) return { state: "out", reason: "not-allowed" }
  if (answer.status === 503 && body?.error === "not-set-up") return { state: "out", reason: "not-set-up" }
  // Not the Worker's own answer (a 404 page, say): there is no Worker here.
  if (!body || typeof body.error !== "string") return { state: "out", reason: "offline" }
  return { state: "out", reason: "error" }
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session>({ state: "loading" })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    check().then((result) => {
      if (current) setSession(result)
    })
    return () => {
      current = false
    }
  }, [attempt])

  const retry = useCallback(() => {
    setSession({ state: "loading" })
    setAttempt((n) => n + 1)
  }, [])

  /** A request found the sign-in over (it lasts 24 hours): the panel says so instead of its pages. */
  const expire = useCallback(() => setSession({ state: "out", reason: "signed-out" }), [])

  return <SessionContext.Provider value={{ session, retry, expire }}>{children}</SessionContext.Provider>
}

export const useSession = () => useContext(SessionContext)
