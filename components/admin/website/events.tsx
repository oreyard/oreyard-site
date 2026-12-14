"use client"

import { ListFilter, MousePointerClick } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { cn } from "cn"

import { Columns } from "@/components/admin/columns"
import { Empty, FailedLine } from "@/components/admin/empty"
import { BarList, Panel } from "@/components/admin/numbers"
import { Breakdown } from "@/components/admin/website/breakdown"
import { useWebsite } from "@/components/admin/website/data"
import { useFilters } from "@/components/admin/website/filters"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { type Events } from "@/lib/admin/website"

/** What each event's details are called (ANALYTICS.md lists them). */
const DETAIL: Record<string, string> = {
  system: "System",
  version: "Version",
  button: "Button",
  to: "Went to",
  task: "Task",
  question: "Question",
  what: "What",
  problem: "Problem",
  depth: "How far down (%)",
}

/** Events over the range, each event, and one event's details (the one picked, in the address). */
export function WebsiteEvents() {
  const params = useSearchParams()
  const router = useRouter()
  const path = usePathname()
  const name = params.get("event")
  const choose = (next: string | null) => {
    const search = new URLSearchParams(params.toString())
    if (next) search.set("event", next)
    else search.delete("event")
    router.replace(`${path}?${search}`, { scroll: false })
  }
  const { data, error, stale, reload } = useWebsite<Events>("events", { name })
  return (
    <div className="flex flex-col gap-4">
      <Panel title={name ? `“${name}” over time` : "Events over time"} action={name && <Button variant="ghost" size="sm" onClick={() => choose(null)}>All events</Button>}>
        {data ? (
          <div className={cn("transition-opacity", stale && "opacity-60")}>
            <Columns points={data.chart} unit={data.range.unit} series={[{ key: "events", label: "Events" }]} height={220} />
          </div>
        ) : error ? (
          <FailedLine error={error} retry={reload} />
        ) : (
          <Skeleton className="h-[220px]" />
        )}
      </Panel>
      <div className="grid gap-4 xl:grid-cols-2">
        <Breakdown title="Events" tabs={[{ field: "event", label: "Events" }]} limit={100} pick={(row) => choose(row.value === name ? null : row.value)} picked={name} />
        <Details name={name} data={data} />
      </div>
    </div>
  )
}

function Details({ name, data }: { name: string | null; data?: Events }) {
  const { add } = useFilters()
  if (!name) {
    // Nothing to pick in this range: no box asking for it. On phones the box would sit under the
    // list, so it only shows beside it.
    if (data && !data.chart.some((point) => Number(point.events) > 0)) return null
    return (
      <div className="hidden xl:flex xl:flex-col">
        <Empty icon={MousePointerClick} title="Pick an event">
          Its details show here.
        </Empty>
      </div>
    )
  }
  const keys = new Map<string, { name: string; n: number }[]>()
  for (const d of data?.details ?? []) keys.set(d.key, [...(keys.get(d.key) ?? []), { name: d.value, n: d.events }])
  return (
    <Panel
      title={`“${name}” details`}
      action={
        <Button variant="outline" size="sm" onClick={() => add({ field: "event", op: "is", value: name })}>
          <ListFilter />
          Only these visits
        </Button>
      }
    >
      {!data ? (
        <Skeleton className="h-40" />
      ) : keys.size ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {[...keys].map(([key, rows]) => (
            <div key={key} className="flex min-w-0 flex-col gap-3">
              <h3 className="text-[13px] font-medium text-muted-foreground">{DETAIL[key] ?? key}</h3>
              <BarList rows={rows.slice(0, 12)} />
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">No details</p>
      )}
    </Panel>
  )
}
