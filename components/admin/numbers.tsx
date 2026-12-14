import { ArrowDown, ArrowUp } from "lucide-react"
import { cn } from "cn"

import { number, type Row } from "@/lib/admin/app"

/** A card of the panel: a title, an optional line under it, something on the right. */
export function Panel({
  title,
  hint,
  action,
  className,
  children,
}: {
  title: React.ReactNode
  hint?: React.ReactNode
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={cn("flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 sm:p-5", className)}>
      <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-[14px] font-medium">{title}</h2>
          {hint && <p className="mt-0.5 text-[12px] text-muted-foreground">{hint}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}

/**
 * How much it changed since the range before, as an arrow and a percentage. Up is good unless
 * `upIsBad`; the arrow says the direction, so the colour never has to.
 */
export function Change({ by, before, upIsBad = false }: { by: number | null; before?: string; upIsBad?: boolean }) {
  if (by === null || !Number.isFinite(by)) return null
  const flat = Math.abs(by) < 0.005
  const good = flat ? null : by > 0 !== upIsBad
  const Arrow = by > 0 ? ArrowUp : ArrowDown
  return (
    <span
      className="inline-flex items-center gap-0.5 text-[12px] font-medium tabular-nums"
      style={{ color: good === null ? "var(--muted-foreground)" : good ? "var(--viz-up)" : "var(--viz-down)" }}
      title={before}
    >
      {!flat && <Arrow className="size-3" aria-hidden />}
      {flat ? "Same" : `${Math.round(Math.abs(by) * 100)}%`}
      {before && <span className="sr-only">, {before}</span>}
    </span>
  )
}

/** One headline number of the range, with its change since the range before. */
export function Tile({
  label,
  value,
  by = null,
  before,
  hint,
  upIsBad,
}: {
  label: string
  value: string
  by?: number | null
  before?: string
  hint?: string
  upIsBad?: boolean
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border bg-card px-4 py-3.5" title={hint}>
      <span className="truncate text-[13px] text-muted-foreground">{label}</span>
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-[26px] leading-tight font-semibold tracking-tight">{value}</span>
        <Change by={by} before={before} upIsBad={upIsBad} />
      </span>
    </div>
  )
}

/**
 * Names with a bar and a number each, biggest bar the longest. With `of`, each bar is that
 * row's share of `of` instead (and says so).
 */
export function BarList({ rows, of, empty = "Nothing yet" }: { rows: Row[]; of?: number; empty?: string }) {
  const most = of ?? Math.max(0, ...rows.map((row) => row.n))
  if (!rows.some((row) => row.n > 0)) return <p className="py-2 text-[13px] text-muted-foreground">{empty}</p>
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => {
        const share = most > 0 ? row.n / most : 0
        return (
          <li key={row.name} className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="min-w-0 truncate">{row.name}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">
                {number(row.n)}
                {of !== undefined && of > 0 && <span className="ml-2 inline-block w-9 text-right">{Math.round(share * 100)}%</span>}
              </span>
            </span>
            <span className={cn("h-1.5 overflow-hidden rounded-full", of === undefined ? "bg-muted" : "bg-[var(--viz-ramp-1)]")}>
              <span className="block h-full rounded-full bg-[var(--viz-1)]" style={{ width: `${Math.min(1, share) * 100}%` }} />
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** A small titled list, for grids of them. */
export function ListBlock({ title, rows, of }: { title: string; rows: Row[]; of?: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h3 className="text-[13px] font-medium text-muted-foreground">{title}</h3>
      <BarList rows={rows} of={of} />
    </div>
  )
}
