"use client"

import { ArrowRight, House } from "lucide-react"
import Link from "next/link"
import { cn } from "cn"

import { Empty } from "@/components/admin/empty"
import { GoalCard } from "@/components/admin/goals"
import { Change, Panel } from "@/components/admin/numbers"
import { useAdminData } from "@/components/admin/use-admin-data"
import { Skeleton } from "@/components/ui/skeleton"
import { change, number } from "@/lib/admin/app"
import type { Home, Metric } from "@/lib/admin/goals"

/** Home: the goals, what's on right now, and this week against last week. */
export function HomePage() {
  const { data, error, stale } = useAdminData<Home>("/admin/api/home", 60_000)
  const metrics = useAdminData<{ metrics: Metric[] }>("/admin/api/goals", 3_600_000).data?.metrics
  if (!data) {
    if (error) return <Empty icon={House} title="No numbers">{error === "offline" ? "No Worker answered." : `The Worker said “${error}”.`}</Empty>
    return (
      <div className="flex flex-col gap-4" aria-busy>
        <Skeleton className="h-12 rounded-xl" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-44 rounded-xl" />
          <Skeleton className="h-44 rounded-xl" />
        </div>
        <Skeleton className="h-48 rounded-xl" />
      </div>
    )
  }
  const byId = new Map((metrics ?? []).map((m) => [m.id, m]))
  return (
    <div className={cn("flex flex-col gap-6 transition-opacity", stale && "opacity-60")}>
      <RightNow data={data} />
      <section className="flex flex-col gap-3">
        <header className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-medium">Goals</h2>
          <Link href="/admin/alerts" className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground">
            Change goals
            <ArrowRight className="size-3.5" />
          </Link>
        </header>
        {data.goals.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data.goals.map((goal) => (
              <GoalCard key={goal.id} goal={goal} metric={byId.get(goal.metric)} />
            ))}
          </div>
        ) : (
          <p className="text-[13px] text-muted-foreground">{data.errors.goals ? "The goals didn't load." : "No goals yet."}</p>
        )}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-[15px] font-medium">The last 7 days</h2>
        <div className="grid gap-4 xl:grid-cols-2">
          <Week
            title="App"
            href="/admin/app"
            failed={data.errors.app}
            stats={
              data.app && [
                ["PCs that opened it", data.app.now.active, data.app.before?.active],
                ["New PCs", data.app.now.new, data.app.before?.new],
                ["Worlds started", data.app.now.started, data.app.before?.started],
                ["Downloads", data.app.now.downloads, data.app.before?.downloads],
              ]
            }
          />
          <Week
            title="Website"
            href="/admin/website"
            failed={data.errors.site}
            stats={
              data.site && [
                ["Visitors", data.site.now.visitors, data.site.before.visitors],
                ["Visits", data.site.now.visits, data.site.before.visits],
                ["Views", data.site.now.views, data.site.before.views],
                ["Download clicks", data.site.now.downloads, data.site.before.downloads],
              ]
            }
          />
        </div>
      </section>
    </div>
  )
}

function RightNow({ data: { app, site } }: { data: Home }) {
  const on = (app?.live.pcs ?? 0) + (site?.here ?? 0) > 0
  const item = (n: number | undefined, one: string, more: string, href: string) => (
    <Link href={href} className="hover:text-foreground">
      <span className="font-medium text-foreground tabular-nums">{n === undefined ? "–" : number(n)}</span> {n === 1 ? one : more}
    </Link>
  )
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border bg-card px-4 py-3 text-[13px] text-muted-foreground">
      <span className="flex items-center gap-2 font-medium text-foreground">
        <span className="relative flex size-2">
          {on && <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--viz-1)] opacity-60 motion-reduce:hidden" />}
          <span className={cn("relative inline-flex size-2 rounded-full", on ? "bg-[var(--viz-1)]" : "bg-muted-foreground/50")} />
        </span>
        Right now
      </span>
      {item(app?.live.pcs, "PC with Oreyard open", "PCs with Oreyard open", "/admin/app")}
      {item(app?.live.servers, "world on", "worlds on", "/admin/app")}
      {item(app?.live.players, "player", "players", "/admin/app")}
      {item(site?.here, "website visitor", "website visitors", "/admin/website/realtime")}
    </div>
  )
}

/** Four numbers of the last 7 days, each against the 7 days before. */
function Week({ title, href, stats, failed }: { title: string; href: string; stats: [string, number | null, number | null | undefined][] | null; failed?: string }) {
  return (
    <Panel
      title={title}
      action={
        <Link href={href} className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[12px] text-muted-foreground hover:bg-accent hover:text-foreground">
          More
          <ArrowRight className="size-3.5" />
        </Link>
      }
    >
      {stats ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
          {stats.map(([label, value, before]) => (
            <div key={label} className="flex min-w-0 flex-col gap-1">
              <span className="truncate text-[12px] text-muted-foreground">{label}</span>
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-[22px] leading-tight font-semibold tracking-tight tabular-nums">{value === null ? "–" : number(value)}</span>
                <Change by={change(value, before)} before={before === null || before === undefined ? undefined : `The 7 days before: ${number(before)}`} />
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">
          No numbers: {failed === "no-counter" ? "no link to the app's counter." : "they didn't answer."}
        </p>
      )}
    </Panel>
  )
}
