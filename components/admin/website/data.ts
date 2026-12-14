"use client"

import { useSearchParams } from "next/navigation"

import { useNow, useRange } from "@/components/admin/range-picker"
import { useAdminData } from "@/components/admin/use-admin-data"
import { spanOf } from "@/lib/admin/range"
import { readFilters, writeFilters } from "@/lib/admin/website"

const seconds = (date: Date) => String(Math.floor(date.getTime() / 1000))

/**
 * Asks /admin/api/website/<part> for the header's range and the address's filters, in the browser's
 * time (`tz`: minutes from UTC). Every minute, as the site's numbers change slowly.
 */
export function useWebsite<T>(
  part: string,
  extra: Record<string, string | null | undefined> = {},
  { filtered = true, ranged = true, every = 60_000 }: { filtered?: boolean; ranged?: boolean; every?: number } = {},
) {
  const { range } = useRange()
  const params = useSearchParams()
  const now = useNow()
  const search = new URLSearchParams()
  if (ranged) {
    const span = spanOf(range, now)
    if (span.start) search.set("start", seconds(span.start))
    search.set("end", seconds(span.end))
    search.set("unit", span.unit)
    search.set("tz", String(-(span.start ?? span.end).getTimezoneOffset()))
  }
  if (filtered) {
    const { filters, match } = readFilters(new URLSearchParams(params.toString()))
    writeFilters(search, filters, match)
  }
  for (const [key, value] of Object.entries(extra)) if (value !== null && value !== undefined) search.set(key, value)
  return useAdminData<T>(`/admin/api/website/${part}?${search}`, every)
}

/** Why there are no numbers, in words. */
export function failure(error: string) {
  if (error === "no-visits") return "this Worker has no VISITS database."
  if (error === "visits-failed") return "the database didn't answer."
  if (error === "offline") return "no Worker answered."
  return `the Worker said “${error}”.`
}
