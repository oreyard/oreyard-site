"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { number } from "@/lib/admin/app"

export type Unit = "hour" | "day" | "month"

const formats: Record<Unit | "tick-month", Intl.DateTimeFormat> = {
  hour: new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
  day: new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" }),
  month: new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }),
  "tick-month": new Intl.DateTimeFormat("en-GB", { month: "short" }),
}
const tickDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" })

/** How a point's time reads: on the axis (short) and in the tooltip (long). */
export function when(at: number, unit: Unit, long = false) {
  const date = new Date(at * 1000)
  if (unit === "hour") return formats.hour.format(date)
  if (unit === "day") return (long ? formats.day : tickDay).format(date)
  return (long ? formats.month : formats["tick-month"]).format(date)
}

/**
 * Columns over time: one or two series side by side, each in its own colour (`--viz-1`, `--viz-2`).
 * One axis; a legend when there are two; every value in the tooltip.
 */
export function Columns<K extends string>({
  points,
  unit,
  series,
  height = 240,
  decimals = false,
}: {
  points: ({ at: number } & Record<K, number>)[]
  unit: Unit
  series: { key: K; label: string }[]
  height?: number
  decimals?: boolean
}) {
  const config = Object.fromEntries(series.map((s, i) => [s.key, { label: s.label, color: `var(--viz-${i + 1})` }])) satisfies ChartConfig
  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height }}>
      <BarChart data={points} barGap={2} barCategoryGap="18%" margin={{ top: 4, right: 0, bottom: 0, left: 0 }} accessibilityLayer>
        <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
        <XAxis
          dataKey="at"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={28}
          tickFormatter={(at: number) => when(at, unit)}
        />
        <YAxis width={36} tickLine={false} axisLine={false} allowDecimals={decimals} tickFormatter={(n: number) => number(n)} />
        <ChartTooltip
          cursor={{ fill: "var(--viz-grid)" }}
          content={<ChartTooltipContent indicator="line" labelFormatter={(_, payload) => when(Number(payload?.[0]?.payload?.at), unit, true)} />}
        />
        {series.length > 1 && (
          // In the series' own order (Recharts sorts by name otherwise).
          <ChartLegend content={<ChartLegendContent />} itemSorter={(item) => series.findIndex((s) => s.key === item.dataKey)} />
        )}
        {series.map((s) => (
          <Bar key={s.key} dataKey={s.key} fill={`var(--color-${s.key})`} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        ))}
      </BarChart>
    </ChartContainer>
  )
}
