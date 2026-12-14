"use client"

import { Globe } from "lucide-react"
import Link from "next/link"
import { cn } from "cn"

import { Columns } from "@/components/admin/columns"
import { Empty } from "@/components/admin/empty"
import { Panel, Tile } from "@/components/admin/numbers"
import { Breakdown } from "@/components/admin/website/breakdown"
import { failure, useWebsite } from "@/components/admin/website/data"
import { HeatGrid } from "@/components/admin/website/heat-grid"
import { Skeleton } from "@/components/ui/skeleton"
import { change } from "@/lib/admin/app"
import { duration, number, type Overview as Numbers, type Summary } from "@/lib/admin/website"

const longDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" })

/** The site's visits for the range and filters: who, how many, from where, on what, and when. */
export function WebsiteOverview() {
  const { data, error, stale } = useWebsite<Numbers>("overview")
  if (!data) return error ? <Failed error={error} /> : <Loading />
  if (data.since === null) return <NoVisits />
  return (
    <div className={cn("flex flex-col gap-4 transition-opacity", stale && "opacity-60")} aria-busy={stale}>
      <Here n={data.here} />
      <Tiles data={data} />
      <Panel title={TITLE[data.range.unit]}>
        <Columns
          points={data.chart}
          unit={data.range.unit}
          series={[
            { key: "visitors", label: "Visitors" },
            { key: "views", label: "Views" },
          ]}
          height={260}
        />
      </Panel>
      <div className="grid gap-4 xl:grid-cols-2">
        <Breakdown
          title="Pages"
          more="/admin/website/pages"
          tabs={[
            { field: "path", label: "Pages" },
            { field: "entry", label: "First" },
            { field: "exit", label: "Last" },
          ]}
        />
        <Breakdown
          title="Sources"
          more="/admin/website/sources"
          tabs={[
            { field: "referrer", label: "Sites" },
            { field: "channel", label: "Channels" },
            { field: "utm_source", label: "UTM" },
          ]}
        />
        <Breakdown
          title="Places"
          more="/admin/website/places"
          tabs={[
            { field: "country", label: "Countries" },
            { field: "region", label: "States" },
            { field: "city", label: "Cities" },
          ]}
        />
        <Breakdown
          title="Devices"
          more="/admin/website/devices"
          tabs={[
            { field: "browser", label: "Browsers" },
            { field: "os", label: "Systems" },
            { field: "device", label: "Devices" },
          ]}
        />
      </div>
      <HeatGrid />
      <p className="px-1 text-[12px] text-muted-foreground">Kept since {longDay.format(new Date(data.since * 1000))}.</p>
      {error && <p className="px-1 text-[12px] text-[var(--viz-down)]">Not up to date: {failure(error)}</p>}
    </div>
  )
}

const TITLE = { hour: "Visitors and views by the hour", day: "Visitors and views by the day", month: "Visitors and views by the month" }

/** Visitors in the last 30 minutes, whatever the range and filters. */
function Here({ n }: { n: number }) {
  return (
    <Link
      href="/admin/website/realtime"
      className="flex w-fit items-center gap-2 rounded-lg border bg-card px-3 py-2 text-[13px] text-muted-foreground hover:bg-accent"
    >
      <span className="relative flex size-2">
        {n > 0 && <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--viz-1)] opacity-60 motion-reduce:hidden" />}
        <span className={cn("relative inline-flex size-2 rounded-full", n > 0 ? "bg-[var(--viz-1)]" : "bg-muted-foreground/50")} />
      </span>
      <span>
        <span className="font-medium text-foreground tabular-nums">{number(n)}</span> {n === 1 ? "visitor" : "visitors"} in the last 30 minutes
      </span>
    </Link>
  )
}

function Tiles({ data: { now, before, range } }: { data: Numbers }) {
  const days = Math.round((range.to - range.from) / 86400)
  const earlier = days <= 1 ? "The day before" : `The ${days} days before`
  const rate = (s: Summary) => (s.visits > 0 ? s.bounces / s.visits : null)
  const time = (s: Summary) => (s.visits > 0 ? s.time / s.visits : null)
  const tile = (label: string, value: number | null, was: number | null | undefined, show: (n: number) => string, more: { upIsBad?: boolean; hint?: string } = {}) => (
    <Tile
      key={label}
      label={label}
      value={value === null ? "–" : show(value)}
      by={change(value, was)}
      before={was === null || was === undefined ? undefined : `${earlier}: ${show(was)}`}
      {...more}
    />
  )
  const pct = (n: number) => `${Math.round(n * 100)}%`
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {tile("Visitors", now.visitors, before?.visitors, number, { hint: "Each browser once. Its code changes every month, so a longer range counts some people twice." })}
      {tile("Visits", now.visits, before?.visits, number, { hint: "A new visit after 30 minutes away." })}
      {tile("Views", now.views, before?.views, number)}
      {tile("Left after one page", rate(now), before ? rate(before) : null, pct, { upIsBad: true, hint: "Visits that saw one page only (the bounce rate)." })}
      {tile("Time on the site", time(now), before ? time(before) : null, duration, { hint: "A visit's first to last hit, on average. The last page's own time can't be known." })}
    </div>
  )
}

function NoVisits() {
  return (
    <Empty icon={Globe} title="No visits yet">
      The site keeps its own copy of each visit from now on.
    </Empty>
  )
}

function Failed({ error }: { error: string }) {
  return (
    <Empty icon={Globe} title="No numbers">
      {failure(error)[0].toUpperCase() + failure(error).slice(1)}
    </Empty>
  )
}

export function Loading() {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      <Skeleton className="h-9 w-64 rounded-lg" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-[84px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-xl" />
    </div>
  )
}

