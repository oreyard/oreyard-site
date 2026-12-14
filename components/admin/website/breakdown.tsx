"use client"

import { ArrowRight } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"
import { cn } from "cn"

import { FailedLine } from "@/components/admin/empty"
import { Panel } from "@/components/admin/numbers"
import { useWebsite } from "@/components/admin/website/data"
import { useFilters } from "@/components/admin/website/filters"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FIELD_NAME, OP_NAME, number, percent, said, shown, type Field, type Table, type TableField, type TableRow } from "@/lib/admin/website"

export type Tab = { field: TableField; label: string }

/** Which numbers a table shows: the first one is what it's sorted by, and what the share is of. */
const COLUMNS: Partial<Record<TableField, [keyof TableRow, string][]>> = {
  path: [["views", "Views"], ["visitors", "Visitors"]],
  entry: [["visits", "Visits"]],
  exit: [["visits", "Visits"]],
  event: [["events", "Times"], ["visitors", "Visitors"]],
}
const columnsOf = (field: TableField) => COLUMNS[field] ?? [["visitors", "Visitors"], ["views", "Views"]]

/** The field a row filters by: a visit's first or last page is a page. */
const filterField = (field: TableField): Field => (field === "entry" || field === "exit" ? "path" : field)

/**
 * A card with one table, or tabs of them: the range's values, most first. Clicking a row filters
 * every page by it. `more`: where the whole list is.
 */
export function Breakdown({
  title,
  tabs,
  limit = 10,
  more,
  className,
  height,
  pick,
  picked,
}: {
  title: string
  tabs: Tab[]
  limit?: number
  more?: string
  className?: string
  /** The list scrolls past this height. */
  height?: string
  /** Instead of filtering: what a click does (the Events page picks an event). */
  pick?: (row: TableRow) => void
  picked?: string | null
}) {
  const [tab, setTab] = useState(tabs[0].field)
  const field = tabs.find((t) => t.field === tab)?.field ?? tabs[0].field
  const { data, error, stale, reload } = useWebsite<Table>("table", { field, limit: String(limit) })
  return (
    <Panel
      title={title}
      className={className}
      action={
        <div className="flex items-center gap-1">
          {tabs.length > 1 && (
            <Tabs value={field} onValueChange={(next) => setTab(next as TableField)}>
              <TabsList>
                {tabs.map((t) => (
                  <TabsTrigger key={t.field} value={t.field} className="text-[12px]">
                    {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}
          {more && <More href={more} />}
        </div>
      }
    >
      {data ? (
        <div className={cn("transition-opacity", stale && "opacity-60")} aria-busy={stale}>
          <Rows table={data} field={field} height={height} pick={pick} picked={picked} />
          {data.more && limit > 10 && <p className="pt-3 text-[12px] text-muted-foreground">The first {number(limit)} only.</p>}
        </div>
      ) : error ? (
        <FailedLine error={error} retry={reload} />
      ) : (
        <div className="flex flex-col gap-2.5">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-6" />
          ))}
        </div>
      )}
    </Panel>
  )
}

/** "More →": a page of its own, with the same range and filters. */
function More({ href }: { href: string }) {
  const params = useSearchParams()
  const search = params.toString()
  return (
    <Link
      href={search ? `${href}?${search}` : href}
      className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[12px] text-muted-foreground hover:bg-accent hover:text-foreground"
    >
      More
      <ArrowRight className="size-3.5" />
    </Link>
  )
}

function Rows({
  table,
  field,
  height,
  pick,
  picked,
}: {
  table: Table
  field: TableField
  height?: string
  pick?: (row: TableRow) => void
  picked?: string | null
}) {
  const { add } = useFilters()
  const columns = columnsOf(field)
  const [main] = columns[0]
  const whole = main === "visitors" ? table.total.visitors : main === "events" ? table.total.events : main === "visits" ? table.total.visits : table.total.views
  if (!table.rows.length) return <p className="py-2 text-[13px] text-muted-foreground">None in this range</p>
  return (
    <div className="flex flex-col" style={height ? { maxHeight: height, overflowY: "auto" } : undefined}>
      <div className="flex items-center gap-3 border-b pb-2 text-[12px] text-muted-foreground">
        <span className="flex-1">{field === "entry" ? "First page" : field === "exit" ? "Last page" : FIELD_NAME[filterField(field)]}</span>
        {columns.map(([key, label]) => (
          <span key={key} className="w-12 text-right sm:w-16">
            {label}
          </span>
        ))}
        <span className="w-10 text-right">Share</span>
      </div>
      <ul className="flex flex-col pt-1">
        {table.rows.map((row) => {
          const s = shown(field, row.value)
          const share = whole > 0 ? Number(row[main]) / whole : 0
          const by = filterField(field)
          const label = pick ? `Show ${said(field, row.value)}` : `Filter: ${FIELD_NAME[by]} ${OP_NAME.is} ${said(field, row.value)}`
          return (
            <li key={String(row.value)}>
              <button
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={pick ? picked === row.value : undefined}
                onClick={() => (pick ? pick(row) : add({ field: by, op: "is", value: row.value ?? "" }))}
                className={cn(
                  "group relative flex w-full items-center gap-3 rounded-md px-1.5 py-1.5 text-left text-[13px] hover:bg-accent focus-visible:bg-accent focus-visible:outline-none",
                  picked === row.value && "bg-accent",
                )}
              >
                {/* The row's share, as a bar behind it. */}
                <span aria-hidden className="absolute inset-y-1 left-0 rounded-[4px] bg-[var(--viz-ramp-1)] opacity-45" style={{ width: `${share * 100}%` }} />
                <span className="relative flex min-w-0 flex-1 items-center gap-2">
                  {s.flag && <span aria-hidden className="shrink-0">{s.flag}</span>}
                  <span className={cn("truncate", s.none && "text-muted-foreground", field === "path" || field === "entry" || field === "exit" ? "font-mono text-[12px]" : "")}>
                    {s.text}
                  </span>
                  {s.after && <span className="min-w-0 flex-1 basis-0 truncate text-[12px] text-muted-foreground">{s.after}</span>}
                </span>
                {columns.map(([key]) => (
                  <span key={key} className="relative w-12 text-right tabular-nums sm:w-16">
                    {number(Number(row[key]))}
                  </span>
                ))}
                <span className="relative w-10 text-right text-muted-foreground tabular-nums">{percent(Number(row[main]), whole)}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
