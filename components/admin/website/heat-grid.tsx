"use client"

import { useState } from "react"

import { Panel } from "@/components/admin/numbers"
import { useWebsite } from "@/components/admin/website/data"
import { Skeleton } from "@/components/ui/skeleton"
import { many, type Hours } from "@/lib/admin/website"

/** Monday first; the numbers are SQLite's (0 is Sunday). */
const DAYS: [number, string, string][] = [
  [1, "Mon", "Monday"],
  [2, "Tue", "Tuesday"],
  [3, "Wed", "Wednesday"],
  [4, "Thu", "Thursday"],
  [5, "Fri", "Friday"],
  [6, "Sat", "Saturday"],
  [0, "Sun", "Sunday"],
]
const HOURS = Array.from({ length: 24 }, (_, h) => h)
const RAMP = [1, 2, 3, 4, 5].map((step) => `var(--viz-ramp-${step})`)
const two = (n: number) => String(n).padStart(2, "0")

/** Visitors in each hour of each weekday, in one green, light to dark; the hovered one is spelled out. */
export function HeatGrid() {
  const { data } = useWebsite<Hours>("hours")
  const [hover, setHover] = useState<{ day: number; hour: number } | null>(null)
  if (!data) {
    return (
      <Panel title="When people come">
        <Skeleton className="h-52" />
      </Panel>
    )
  }
  const at = new Map(data.cells.map((c) => [`${c.day}:${c.hour}`, c]))
  const most = Math.max(0, ...data.cells.map((c) => c.visitors))
  const fill = (n: number) => (n === 0 || most === 0 ? "var(--viz-none)" : RAMP[Math.min(4, Math.ceil((n / most) * 5) - 1)])
  const shown = hover ? at.get(`${hover.day}:${hover.hour}`) : null
  const dayName = hover ? DAYS.find(([d]) => d === hover.day)?.[2] : null
  const top = data.cells.reduce<Hours["cells"][number] | null>((best, c) => (!best || c.visitors > best.visitors ? c : best), null)
  const busiest = top && top.visitors > 0 ? `${DAYS.find(([d]) => d === top.day)?.[2]} ${two(top.hour)}:00, ${many(top.visitors, "visitor")}` : null
  return (
    <Panel title="When people come" hint="Visitors in each hour of the week, in your time">
      <div className="overflow-x-auto">
        <div
          className="grid min-w-[300px] grid-cols-[30px_repeat(24,minmax(0,1fr))] gap-[2px]"
          onMouseLeave={() => setHover(null)}
          role="img"
          aria-label={busiest ? `Visitors by weekday and hour. The busiest hour: ${busiest}.` : "No visitors in this range."}
        >
          {DAYS.map(([day, short]) => (
            <div key={day} className="contents">
              <span className="self-center text-[11px] text-muted-foreground">{short}</span>
              {HOURS.map((hour) => {
                const cell = at.get(`${day}:${hour}`)
                const n = cell?.visitors ?? 0
                return (
                  <span
                    key={hour}
                    onMouseEnter={() => setHover({ day, hour })}
                    className="h-3.5 rounded-[2px] outline-offset-1 sm:h-5 sm:rounded-[3px] hover:outline hover:outline-2 hover:outline-[var(--foreground)]"
                    style={{ background: fill(n) }}
                  />
                )
              })}
            </div>
          ))}
          <span />
          {HOURS.map((hour) => (
            <span key={hour} className="pt-1 text-center text-[10px] text-muted-foreground tabular-nums">
              {hour % 6 === 0 ? two(hour) : ""}
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-muted-foreground">
        <span className="tabular-nums" aria-live="polite">
          {hover && dayName
            ? `${dayName} ${two(hover.hour)}:00–${two((hover.hour + 1) % 24)}:00: ${many(shown?.visitors ?? 0, "visitor")}, ${many(shown?.views ?? 0, "view")}`
            : "Point at an hour"}
        </span>
        <span className="flex items-center gap-1.5">
          Fewer
          {["var(--viz-none)", ...RAMP].map((color) => (
            <span key={color} className="size-3 rounded-[3px]" style={{ background: color }} />
          ))}
          More
        </span>
      </div>
    </Panel>
  )
}
