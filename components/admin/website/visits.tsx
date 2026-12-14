"use client"

import { ChevronRight, FileText, Monitor, Users, Zap } from "lucide-react"
import { Fragment, useState } from "react"
import { cn } from "cn"

import { Empty, FailedLine } from "@/components/admin/empty"
import { useNow } from "@/components/admin/range-picker"
import { useAdminData } from "@/components/admin/use-admin-data"
import { useWebsite } from "@/components/admin/website/data"
import { DEVICE_ICON } from "@/components/admin/website/realtime"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ago, duration, eventWords, many, shown, type Step, type Visit, type Visits } from "@/lib/admin/website"

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
const ordinal = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"}`

/** One row per visit in the range (that matches the filters), the last seen first; a row opens to what it did. */
export function WebsiteVisits() {
  // Each "Show older" adds a page of 50, from where the last one ended.
  const [pages, setPages] = useState<(string | null)[]>([null])
  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8" />
              <TableHead>Last seen</TableHead>
              <TableHead>Where</TableHead>
              <TableHead className={WIDE}>On</TableHead>
              <TableHead className={WIDE}>Came from</TableHead>
              <TableHead className="text-right">Pages</TableHead>
              <TableHead className={cn(WIDE, "text-right")}>Time</TableHead>
              <TableHead className={WIDE}>Visitor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pages.map((after, i) => (
              <Chunk key={after ?? "newest"} after={after} last={i === pages.length - 1} older={(next) => setPages((all) => [...all, next])} />
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="px-1 text-[12px] text-muted-foreground">A visitor is a code for one browser; it changes every month. No names, no addresses.</p>
    </div>
  )
}

function Chunk({ after, last, older }: { after: string | null; last: boolean; older: (next: string) => void }) {
  // The newest page keeps up; older ones don't change.
  const { data, error, reload } = useWebsite<Visits>("visits", { after }, { every: after ? 3_600_000 : 60_000 })
  const now = Math.floor(useNow().getTime() / 1000)
  if (!data) {
    if (error) return (
      <MessageRow>
        <FailedLine error={error} retry={reload} />
      </MessageRow>
    )
    return (
      <TableRow>
        <TableCell colSpan={8}>
          <div className="flex flex-col gap-2 py-1">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-6" />
            ))}
          </div>
        </TableCell>
      </TableRow>
    )
  }
  if (!data.visits.length && !after) {
    return (
      <TableRow>
        <TableCell colSpan={8} className="p-0">
          <Empty icon={Users} title="No visits in this range" />
        </TableCell>
      </TableRow>
    )
  }
  return (
    <>
      {data.visits.map((visit) => (
        <VisitRow key={visit.visit} visit={visit} now={now} />
      ))}
      {last && data.next && (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={8} className="text-center">
            <Button variant="outline" size="sm" onClick={() => older(data.next!)}>
              Show older
            </Button>
          </TableCell>
        </TableRow>
      )}
    </>
  )
}

/** Columns only shown from tablets up; phones get their words in the place's second line. */
const WIDE = "hidden sm:table-cell"

function MessageRow({ children }: { children: React.ReactNode }) {
  return (
    <TableRow>
      <TableCell colSpan={8} className="text-[13px] text-muted-foreground">
        {children}
      </TableCell>
    </TableRow>
  )
}

function VisitRow({ visit, now }: { visit: Visit; now: number }) {
  const [open, setOpen] = useState(false)
  const Device = DEVICE_ICON[visit.device] ?? Monitor
  const place = visit.city
    ? shown("city", `${visit.country ?? ""}|${visit.region ?? ""}|${visit.city}`)
    : visit.country
      ? shown("country", visit.country)
      : { text: "Unknown", none: true }
  const from = visit.referrer ?? visit.utm_source
  return (
    <Fragment>
      <TableRow className="cursor-pointer" onClick={() => setOpen(!open)} aria-expanded={open}>
        <TableCell>
          <button type="button" className="flex items-center text-muted-foreground" aria-label={open ? "Hide what this visit did" : "Show what this visit did"}>
            <ChevronRight className={cn("size-4 transition-transform", open && "rotate-90")} />
          </button>
        </TableCell>
        <TableCell className="whitespace-nowrap tabular-nums">{ago(visit.last, now)}</TableCell>
        <TableCell className="max-w-48 whitespace-nowrap sm:max-w-none">
          <span className="block truncate">
            {"flag" in place && place.flag && <span className="mr-1.5">{place.flag}</span>}
            <span className={cn("none" in place && place.none && "text-muted-foreground")}>{place.text}</span>
            {"after" in place && place.after && <span className="ml-1.5 text-muted-foreground">{place.after}</span>}
          </span>
          {/* On phones, the columns hidden there, as a second line. */}
          <span className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-muted-foreground sm:hidden">
            <Device className="size-3 shrink-0" aria-label={visit.device} />
            <span className="truncate">
              {visit.browser} · {from ?? "Direct"}
            </span>
          </span>
        </TableCell>
        <TableCell className={cn(WIDE, "whitespace-nowrap")}>
          <span className="inline-flex items-center gap-1.5">
            <Device className="size-3.5 text-muted-foreground" aria-label={visit.device} />
            {visit.browser} · {visit.os}
          </span>
        </TableCell>
        <TableCell className={cn(WIDE, "whitespace-nowrap")}>
          {from ?? <span className="text-muted-foreground">Direct</span>}
          {visit.utm_campaign && <span className="ml-1.5 text-muted-foreground">{visit.utm_campaign}</span>}
        </TableCell>
        <TableCell className="text-right tabular-nums">
          {visit.views}
          {visit.events > 0 && <span className="ml-1.5 hidden text-muted-foreground sm:inline">+{many(visit.events, "event")}</span>}
        </TableCell>
        <TableCell className={cn(WIDE, "text-right whitespace-nowrap tabular-nums")}>{visit.last > visit.first ? duration(visit.last - visit.first) : "–"}</TableCell>
        <TableCell className={cn(WIDE, "whitespace-nowrap")}>
          <span className="font-mono text-[12px]">#{visit.visitor}</span>
          {visit.nth > 1 && <span className="ml-1.5 text-[12px] text-muted-foreground">{ordinal(visit.nth)} visit</span>}
        </TableCell>
      </TableRow>
      {open && (
        <TableRow className="hover:bg-transparent">
          <TableCell />
          <TableCell colSpan={7} className="max-w-0 sm:max-w-none">
            <p className="mb-1 flex flex-wrap gap-x-3 text-[12px] text-muted-foreground sm:hidden">
              <span>
                {visit.browser} · {visit.os}
              </span>
              {visit.last > visit.first && <span>{duration(visit.last - visit.first)}</span>}
              <span className="font-mono">#{visit.visitor}</span>
              {visit.nth > 1 && <span>{ordinal(visit.nth)} visit</span>}
              {visit.utm_campaign && <span>{visit.utm_campaign}</span>}
            </p>
            <Steps id={visit.visit} />
          </TableCell>
        </TableRow>
      )}
    </Fragment>
  )
}

/** What one visit did, in order. */
function Steps({ id }: { id: string }) {
  const { data, error, reload } = useAdminData<{ steps: Step[] }>(`/admin/api/website/visit?id=${id}`, 600_000)
  if (!data) return error ? <FailedLine error={error} retry={reload} /> : <Skeleton className="h-16" />
  return (
    <ol className="flex flex-col gap-1.5 py-1">
      {data.steps.map((step, i) => (
        <li key={i} className="flex items-center gap-3 text-[13px]">
          <span className="w-16 shrink-0 text-muted-foreground tabular-nums">{clock.format(new Date(step.at * 1000))}</span>
          {step.name ? <Zap className="size-3.5 shrink-0 text-[var(--viz-1)]" /> : <FileText className="size-3.5 shrink-0 text-muted-foreground" />}
          <span className={cn("truncate", !step.name && "font-mono text-[12px]")}>{step.name ? eventWords(step.name, step.data) : step.path}</span>
          {step.name && <span className="truncate font-mono text-[12px] text-muted-foreground">{step.path}</span>}
        </li>
      ))}
    </ol>
  )
}
