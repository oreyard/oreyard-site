// Writes lib/admin/country-centres.json: where each country's dot goes on the admin panel's map,
// as [longitude, latitude], by two-letter code. Run it again only if world-atlas changes:
//   node scripts/country-centres.mjs
// The 50 m shapes are used because the 110 m ones leave out small places (Singapore, Malta,
// Bahrain…). The dot goes in the middle of a country's biggest piece of land, so France's sits
// in France, not out at sea between its islands, and the USA's isn't pulled north by Alaska.

import { readFileSync, writeFileSync } from "node:fs"
import { geoArea, geoCentroid } from "d3-geo"
import countries from "i18n-iso-countries"
import { feature } from "topojson-client"

const world = JSON.parse(readFileSync(new URL("../node_modules/world-atlas/countries-50m.json", import.meta.url), "utf8"))
const shapes = feature(world, world.objects.countries).features

const round = (n) => Math.round(n * 10) / 10
const centres = {}
for (const shape of shapes) {
  const code = countries.numericToAlpha2(String(shape.id))
  if (!code || !shape.geometry) continue
  const pieces =
    shape.geometry.type === "MultiPolygon"
      ? shape.geometry.coordinates.map((coordinates) => ({ type: "Polygon", coordinates }))
      : [shape.geometry]
  const biggest = pieces.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a))
  centres[code] = geoCentroid(biggest).map(round)
}

const sorted = Object.fromEntries(Object.entries(centres).sort(([a], [b]) => a.localeCompare(b)))
writeFileSync(new URL("../lib/admin/country-centres.json", import.meta.url), JSON.stringify(sorted) + "\n")
console.log(`${Object.keys(sorted).length} countries`)
