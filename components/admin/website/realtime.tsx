"use client"

import { FileText, Monitor, Smartphone, Tablet, Zap } from "lucide-react"
import { cn } from "cn"

import { Columns } from "@/components/admin/columns"
import { BarList, Panel } from "@/components/admin/numbers"
import { useWebsite } from "@/components/admin/website/data"
import { Loading } from "@/components/admin/website/overview"
import { Failed, NotUpToDate } from "@/components/admin/empty"
import { ago, eventWords, number, said, shown, type Realtime as Numbers } from "@/lib/admin/website"

export const DEVICE_ICON = { computer: Monitor, phone: Smartphone, tablet: Tablet } as Record<string, typeof Monitor>

/** The last 30 minutes, asked for again every 10 seconds; the range and filters don't apply. */
export function WebsiteRealtime() {
  const { data, error, reload } = useWebsite<Numbers>("realtime", {}, { filtered: false, ranged: false, every: 10_000 })
  if (!data) return error ? <Failed error={error} retry={reload} /> : <Loading />
  const { now } = data
  const item = (n: number, one: string, more = `${one}s`) => (
    <span>
      <span className="font-medium text-foreground tabular-nums">{number(n)}</span> {n === 1 ? one : more}
    </span>
  )
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border bg-card px-4 py-3 text-[13px] text-muted-foreground">
        <span className="flex items-center gap-2 font-medium text-foreground">
          <span className="relative flex size-2">
            {now.visitors > 0 && <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--viz-1)] opacity-60 motion-reduce:hidden" />}
            <span className={cn("relative inline-flex size-2 rounded-full", now.visitors > 0 ? "bg-[var(--viz-1)]" : "bg-muted-foreground/50")} />
          </span>
          Last 30 minutes
        </span>
        {item(now.visitors, "visitor")}
        {item(now.visits, "visit")}
        {item(now.views, "view")}
        {item(now.events, "event")}
        {error && (
          <span className="ml-auto">
            <NotUpToDate error={error} />
          </span>
        )}
      </div>
      <Panel title="Each minute">
        <Columns
          points={data.chart}
          unit="hour"
          series={[
            { key: "visitors", label: "Visitors" },
            { key: "views", label: "Views" },
          ]}
          height={180}
        />
      </Panel>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="As it happens" hint="The newest first">
          {data.feed.length ? (
            <ul className="flex max-h-[560px] flex-col overflow-y-auto">
              {data.feed.map((hit) => {
                const Device = DEVICE_ICON[hit.device] ?? Monitor
                const place = shown("city", hit.city ? `${hit.country ?? ""}|${hit.region ?? ""}|${hit.city}` : null)
                const from = hit.referrer ?? hit.utm_source
                return (
                  <li key={`${hit.at}-${hit.visit}-${hit.name}-${hit.path}`} className="flex items-start gap-3 border-b py-2.5 last:border-0">
                    <span className={cn("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md", hit.name ? "bg-[var(--viz-ramp-1)] text-foreground" : "bg-muted text-muted-foreground")}>
                      {hit.name ? <Zap className="size-3.5" /> : <FileText className="size-3.5" />}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[13px]">
                        {hit.name ? eventWords(hit.name, hit.data) : <span className="font-mono text-[12px]">{hit.path}</span>}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-2 text-[12px] text-muted-foreground">
                        <span>{hit.country ? said("country", hit.country) : "Unknown place"}</span>
                        {!place.none && <span>{place.text}</span>}
                        <span className="inline-flex items-center gap-1">
                          <Device className="size-3" aria-label={hit.device} />
                          {hit.browser} · {hit.os}
                        </span>
                        {from && <span>from {from}</span>}
                        <span className="font-mono">#{hit.visitor}</span>
                      </span>
                    </span>
                    <span className="shrink-0 text-[12px] text-muted-foreground tabular-nums">{ago(hit.at, data.at)}</span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-[13px] text-muted-foreground">Nobody in the last 30 minutes</p>
          )}
        </Panel>
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title="Pages" hint="Views">
            <BarList rows={data.pages.map((r) => ({ name: r.value ?? "", n: r.views }))} empty="None" />
          </Panel>
          <Panel title="Came from" hint="Visitors">
            <BarList rows={data.sources.map((r) => ({ name: r.value ?? "Direct", n: r.visitors }))} empty="None" />
          </Panel>
          <Panel title="Countries" hint="Visitors">
            <BarList rows={data.countries.map((r) => ({ name: said("country", r.value), n: r.visitors }))} empty="None" />
          </Panel>
        </div>
      </div>
    </div>
  )
}
