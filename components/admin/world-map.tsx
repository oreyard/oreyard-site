"use client"

import { geoEqualEarth, geoPath, type GeoProjection } from "d3-geo"
import type { Feature, FeatureCollection, Geometry } from "geojson"
import { Maximize2, Minimize2 } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { feature } from "topojson-client"
import type { GeometryCollection, Topology } from "topojson-specification"

import { Button } from "@/components/ui/button"
import { countryName, flag, number } from "@/lib/admin/app"
import centres from "@/lib/admin/country-centres.json"

const WIDTH = 960
const HEIGHT = 440
/** Antarctica: no one runs a Minecraft server there, and it takes a fifth of the map. */
const LEFT_OUT = new Set(["010"])
const ALL = "var(--foreground)"
const LIVE = "var(--ore)"

type Shape = Feature<Geometry, { name: string }>

/** The countries' shapes (world-atlas, 110 m detail), loaded once, when a map first shows. */
let shapes: Promise<Shape[]> | null = null
function loadShapes() {
  shapes ??= import("world-atlas/countries-110m.json").then((module) => {
    const world = (module.default ?? module) as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
    const all = feature(world, world.objects.countries) as FeatureCollection<Geometry, { name: string }>
    return all.features.filter((shape) => !LEFT_OUT.has(String(shape.id)))
  })
  return shapes
}

type Dot = { code: string; x: number; y: number; r: number; n: number; live: number }

/**
 * A dark world with a dot on each country that has some: white for `values`, green (with a slow
 * ring) where `live` has any right now. Bigger dots, bigger numbers. Both are by Cloudflare's
 * two-letter code. The tooltip only adds to the table beside it: every number is there too.
 */
export function WorldMap({ values, live, what }: { values: Record<string, number>; live?: Record<string, number>; what: string }) {
  const [loaded, setLoaded] = useState<Shape[] | null>(null)
  const [big, setBig] = useState(false)

  useEffect(() => {
    let current = true
    loadShapes().then((list) => current && setLoaded(list))
    return () => {
      current = false
    }
  }, [])

  useEffect(() => {
    if (!big) return
    const close = (event: KeyboardEvent) => event.key === "Escape" && setBig(false)
    window.addEventListener("keydown", close)
    return () => window.removeEventListener("keydown", close)
  }, [big])

  const projection = useMemo(
    () => (loaded ? geoEqualEarth().fitSize([WIDTH, HEIGHT], { type: "FeatureCollection", features: loaded }) : null),
    [loaded],
  )
  const land = useMemo(() => {
    if (!loaded || !projection) return []
    const draw = geoPath(projection)
    return loaded.map((shape) => ({ id: String(shape.id), d: draw(shape) ?? "" }))
  }, [loaded, projection])
  const dots = useMemo(() => (projection ? placeDots(projection, values, live ?? {}) : []), [projection, values, live])

  const countries = dots.filter((dot) => dot.n > 0).length
  const liveCount = Object.values(live ?? {}).reduce((a, b) => a + b, 0)
  const map = <Drawing land={land} dots={dots} what={what} />
  const legend = (
    <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-[11px] text-muted-foreground tabular-nums">
      {live && (
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: LIVE }} aria-hidden />
          Open now · {number(liveCount)}
        </span>
      )}
      <span className="flex items-center gap-1.5">
        <span className="size-2 rounded-full" style={{ background: ALL }} aria-hidden />
        {what[0].toUpperCase() + what.slice(1)} · {number(countries)} {countries === 1 ? "country" : "countries"}
      </span>
    </div>
  )

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        {map}
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-0 right-0 size-7 text-muted-foreground"
          onClick={() => setBig(true)}
          aria-label="Show the map full screen"
        >
          <Maximize2 className="size-3.5" />
        </Button>
      </div>
      {legend}
      {big &&
        createPortal(
          <div className="fixed inset-0 z-50 flex flex-col bg-background p-6" role="dialog" aria-modal aria-label={`World map of ${what}`}>
            <div className="flex items-center justify-between gap-4">
              {legend}
              <Button variant="ghost" size="icon" onClick={() => setBig(false)} aria-label="Close the full-screen map">
                <Minimize2 className="size-4" />
              </Button>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <div className="w-full max-w-[min(100%,calc((100svh_-_7rem)*960/440))]">{map}</div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}

/** Where each dot goes and how big it is. Live dots last, so they sit on top. */
function placeDots(projection: GeoProjection, values: Record<string, number>, live: Record<string, number>): Dot[] {
  const where = centres as unknown as Record<string, [number, number]>
  const codes = new Set([...Object.keys(values), ...Object.keys(live)])
  const most = Math.max(1, ...Object.values(values))
  const dots: Dot[] = []
  for (const code of codes) {
    const n = values[code] ?? 0
    const open = live[code] ?? 0
    const at = where[code] && projection(where[code])
    if (!at || (n <= 0 && open <= 0)) continue
    // From 2.5 for one to 7 for the most; by area, so ten times as many isn't ten times as wide.
    dots.push({ code, x: at[0], y: at[1], r: 2.5 + 4.5 * Math.sqrt(Math.max(n, open) / most), n, live: open })
  }
  // Big ones underneath small ones, and green over white.
  return dots.sort((a, b) => Number(a.live > 0) - Number(b.live > 0) || b.r - a.r)
}

function Drawing({ land, dots, what }: { land: { id: string; d: string }[]; dots: Dot[]; what: string }) {
  const [hover, setHover] = useState<{ dot: Dot; x: number; y: number } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const point = (dot: Dot) => (event: React.PointerEvent) => {
    const rect = box.current?.getBoundingClientRect()
    if (rect) setHover({ dot, x: event.clientX - rect.left, y: event.clientY - rect.top })
  }

  return (
    <div ref={box} className="relative" onPointerLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block h-auto w-full" role="img" aria-label={`World map of ${what}`}>
        {land.length === 0 && <rect width={WIDTH} height={HEIGHT} rx={12} fill="var(--viz-none)" opacity={0.4} />}
        <g fill="var(--viz-none)" stroke="var(--viz-grid)" strokeWidth={0.6}>
          {land.map((p) => (
            <path key={p.id} d={p.d} />
          ))}
        </g>
        {dots.map((dot) => {
          const colour = dot.live > 0 ? LIVE : ALL
          return (
            <g key={dot.code} onPointerMove={point(dot)} onPointerEnter={point(dot)}>
              {/* A soft glow, then the dot itself with a ring of the land's colour round it. */}
              <circle cx={dot.x} cy={dot.y} r={dot.r * 2.6} fill={colour} opacity={0.07} />
              {dot.live > 0 && (
                <circle
                  cx={dot.x}
                  cy={dot.y}
                  r={dot.r}
                  fill="none"
                  stroke={LIVE}
                  strokeWidth={1.2}
                  className="origin-center [transform-box:fill-box] motion-safe:animate-[map-ping_2.4s_ease-out_infinite]"
                />
              )}
              <circle cx={dot.x} cy={dot.y} r={dot.r} fill={colour} stroke="var(--card)" strokeWidth={1} />
              {/* Easier to point at than the dot. */}
              <circle cx={dot.x} cy={dot.y} r={Math.max(10, dot.r + 4)} fill="transparent" />
            </g>
          )
        })}
      </svg>
      {hover && (
        <div
          className="pointer-events-none absolute z-10 rounded-lg border bg-popover px-2.5 py-1.5 text-[12px] whitespace-nowrap shadow-lg"
          style={{ left: hover.x + 12, top: hover.y + 12 }}
        >
          <div className="font-medium">
            {flag(hover.dot.code)} {countryName(hover.dot.code)}
          </div>
          <div className="text-muted-foreground tabular-nums">
            {number(hover.dot.n)} {what}
            {hover.dot.live > 0 && <> · {number(hover.dot.live)} open now</>}
          </div>
        </div>
      )}
    </div>
  )
}
