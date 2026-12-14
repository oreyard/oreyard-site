"use client"

import { geoEqualEarth, geoPath } from "d3-geo"
import type { Feature, FeatureCollection, Geometry } from "geojson"
import { alpha2ToNumeric } from "i18n-iso-countries"
import { useEffect, useMemo, useRef, useState } from "react"
import { feature } from "topojson-client"
import type { GeometryCollection, Topology } from "topojson-specification"

import { countryName, flag, number } from "@/lib/admin/app"

const WIDTH = 960
const HEIGHT = 440
const RAMP = [1, 2, 3, 4, 5].map((step) => `var(--viz-ramp-${step})`)
/** Antarctica: no one runs a Minecraft server there, and it takes a fifth of the map. */
const LEFT_OUT = new Set(["010"])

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

/** Which of the five greens a value gets: more is brighter. */
const stepOf = (n: number, most: number) => (n > 0 && most > 0 ? RAMP[Math.min(4, Math.ceil((n / most) * 5) - 1)] : "var(--viz-none)")

/**
 * A world map, each country as green as its number. `values` is by Cloudflare's two-letter code.
 * The tooltip only adds to the table beside it: every number is there too.
 */
export function WorldMap({ values, what }: { values: Record<string, number>; what: string }) {
  const [loaded, setLoaded] = useState<Shape[] | null>(null)
  const [hover, setHover] = useState<{ id: string; name: string; x: number; y: number } | null>(null)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let current = true
    loadShapes().then((list) => current && setLoaded(list))
    return () => {
      current = false
    }
  }, [])

  // The numeric ids world-atlas uses, for the codes Cloudflare gives.
  const byId = useMemo(() => {
    const map = new Map<string, { code: string; n: number }>()
    for (const [code, n] of Object.entries(values)) {
      const id = /^[A-Z]{2}$/.test(code) ? alpha2ToNumeric(code) : undefined
      if (id) map.set(id, { code, n })
    }
    return map
  }, [values])

  const paths = useMemo(() => {
    if (!loaded) return []
    const projection = geoEqualEarth().fitSize([WIDTH, HEIGHT], { type: "FeatureCollection", features: loaded })
    const draw = geoPath(projection)
    return loaded.map((shape) => ({ id: String(shape.id), name: shape.properties.name, d: draw(shape) ?? "" }))
  }, [loaded])

  const most = Math.max(0, ...Object.values(values))
  const hovered = hover ? byId.get(hover.id) : undefined

  return (
    <div ref={box} className="relative" onPointerLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block h-auto w-full" role="img" aria-label={`World map of ${what}`}>
        {!loaded && <rect width={WIDTH} height={HEIGHT} rx={12} fill="var(--viz-none)" opacity={0.4} />}
        {paths.map((p) => {
          const n = byId.get(p.id)?.n ?? 0
          return (
            <path
              key={p.id}
              d={p.d}
              fill={stepOf(n, most)}
              stroke="var(--card)"
              strokeWidth={0.6}
              className="transition-opacity hover:opacity-80"
              onPointerMove={(event) => {
                const rect = box.current?.getBoundingClientRect()
                if (rect) setHover({ id: p.id, name: p.name, x: event.clientX - rect.left, y: event.clientY - rect.top })
              }}
            />
          )
        })}
      </svg>
      {hover && (
        <div
          className="pointer-events-none absolute z-10 rounded-lg border bg-popover px-2.5 py-1.5 text-[12px] shadow-lg"
          style={{ left: hover.x + 12, top: hover.y + 12 }}
        >
          <span className="font-medium tabular-nums">{number(hovered?.n ?? 0)}</span>{" "}
          <span className="text-muted-foreground">{hovered ? `${flag(hovered.code)} ${countryName(hovered.code)}` : hover.name}</span>
        </div>
      )}
      {most > 0 && (
        <div className="mt-2 flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground tabular-nums" aria-hidden>
          <span>1</span>
          {RAMP.map((colour) => (
            <span key={colour} className="h-2 w-5 rounded-sm" style={{ background: colour }} />
          ))}
          <span>{number(most)}</span>
        </div>
      )}
    </div>
  )
}
