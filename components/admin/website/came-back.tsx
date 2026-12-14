"use client"

import { Repeat } from "lucide-react"
import { cn } from "cn"

import { Empty } from "@/components/admin/empty"
import { Panel } from "@/components/admin/numbers"
import { failure, useWebsite } from "@/components/admin/website/data"
import { Skeleton } from "@/components/ui/skeleton"
import { number } from "@/lib/admin/app"
import type { CameBack } from "@/lib/admin/goals"

const day = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" })
/** One green, darker for more: what share came back. */
const STEPS: [number, string][] = [
  [0.5, "var(--viz-ramp-5)"],
  [0.35, "var(--viz-ramp-4)"],
  [0.2, "var(--viz-ramp-3)"],
  [0.1, "var(--viz-ramp-2)"],
  [0, "var(--viz-ramp-1)"],
]
const shade = (share: number) => (share <= 0 ? "var(--viz-none)" : STEPS.find(([least]) => share > least)?.[1] ?? "var(--viz-ramp-1)")

/** Of each day's new visitors, how many came again 1, 2 … 28 days later. */
export function WebsiteCameBack() {
  const { data, error, stale } = useWebsite<CameBack>("retention")
  if (!data) return error ? <Empty icon={Repeat} title="No numbers">{failure(error)}</Empty> : <Skeleton className="h-96 rounded-xl" />
  if (!data.days.length) return <Empty icon={Repeat} title="No new visitors in this range" />
  // All days together: of the visitors who could have come back by then.
  const all = Object.fromEntries(
    data.after.map((n) => {
      const counted = data.days.filter((d) => d.back[n] !== null)
      const of = counted.reduce((sum, d) => sum + d.size, 0)
      return [n, { n: counted.reduce((sum, d) => sum + (d.back[n] ?? 0), 0), of }]
    }),
  )
  const cell = (n: number | null, of: number, key: string) => {
    if (n === null || of === 0) return <td key={key} className="p-[1px]" />
    const share = n / of
    return (
      <td key={key} className="p-[1px]">
        <span
          className="flex h-8 min-w-11 items-center justify-center rounded-[4px] text-[12px] tabular-nums"
          style={{ background: shade(share), color: share > 0.35 ? "var(--background)" : undefined }}
          title={`${number(n)} of ${number(of)}`}
        >
          {Math.round(share * 100)}%
        </span>
      </td>
    )
  }
  return (
    <Panel
      title="Came back"
      hint="Of the visitors whose first visit was that day: the share that came again that many days later. A visitor's code changes every month, so a return in the next month looks like someone new."
      className={cn("transition-opacity", stale && "opacity-60")}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-[13px]">
          <thead>
            <tr className="text-[12px] text-muted-foreground">
              <th className="pb-2 text-left font-normal">First visit</th>
              <th className="pr-3 pb-2 text-right font-normal">Visitors</th>
              {data.after.map((n) => (
                <th key={n} className="pb-2 text-center font-normal">
                  {n === 1 ? "Day 1" : n}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="font-medium">
              <td className="py-1 pr-3 whitespace-nowrap">All</td>
              <td className="pr-3 text-right tabular-nums">{number(data.days.reduce((sum, d) => sum + d.size, 0))}</td>
              {data.after.map((n) => cell(all[n].of ? all[n].n : null, all[n].of, `all-${n}`))}
            </tr>
            {data.days.map((d) => (
              <tr key={d.at}>
                <td className="py-0.5 pr-3 whitespace-nowrap text-muted-foreground">{day.format(new Date(d.at * 1000))}</td>
                <td className="pr-3 text-right tabular-nums">{number(d.size)}</td>
                {data.after.map((n) => cell(d.back[n], d.size, `${d.at}-${n}`))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-end gap-1.5 text-[12px] text-muted-foreground">
        Fewer
        {["var(--viz-none)", ...STEPS.map(([, color]) => color).reverse()].map((color) => (
          <span key={color} className="size-3 rounded-[3px]" style={{ background: color }} />
        ))}
        More
      </div>
    </Panel>
  )
}
