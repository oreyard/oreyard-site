"use client"

import { Panel } from "@/components/admin/numbers"
import { Breakdown, type Tab } from "@/components/admin/website/breakdown"
import { useWebsite } from "@/components/admin/website/data"
import { WorldMap } from "@/components/admin/world-map"
import { Skeleton } from "@/components/ui/skeleton"
import type { Table } from "@/lib/admin/website"

const LONG = 100

/** A page of whole lists, side by side: up to 100 values each. */
function Lists({ lists }: { lists: (Tab & { title: string })[] }) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {lists.map((list) => (
        <Breakdown key={list.field} title={list.title} tabs={[list]} limit={LONG} height="560px" />
      ))}
    </div>
  )
}

export const PagesLists = () => (
  <Lists
    lists={[
      { field: "path", label: "Pages", title: "Pages" },
      { field: "entry", label: "First", title: "First page of a visit" },
      { field: "exit", label: "Last", title: "Last page of a visit" },
    ]}
  />
)

export const SourcesLists = () => (
  <Lists
    lists={[
      { field: "referrer", label: "Sites", title: "Sites" },
      { field: "channel", label: "Channels", title: "Channels" },
      { field: "utm_source", label: "Source", title: "UTM source" },
      { field: "utm_medium", label: "Medium", title: "UTM medium" },
      { field: "utm_campaign", label: "Campaign", title: "UTM campaign" },
    ]}
  />
)

export const DevicesLists = () => (
  <Lists
    lists={[
      { field: "browser", label: "Browsers", title: "Browsers" },
      { field: "os", label: "Systems", title: "Systems" },
      { field: "device", label: "Devices", title: "Devices" },
      { field: "language", label: "Languages", title: "Languages" },
    ]}
  />
)

export function PlacesLists() {
  return (
    <div className="flex flex-col gap-4">
      <Map />
      <Lists
        lists={[
          { field: "country", label: "Countries", title: "Countries" },
          { field: "region", label: "States", title: "States" },
          { field: "city", label: "Cities", title: "Cities" },
        ]}
      />
    </div>
  )
}

/** Visitors in each country, on the map. */
function Map() {
  const { data } = useWebsite<Table>("table", { field: "country", limit: "300" })
  return (
    <Panel title="Where visitors are">
      {data ? <WorldMap values={Object.fromEntries(data.rows.filter((r) => r.value).map((r) => [r.value!, r.visitors]))} what="visitors" /> : <Skeleton className="h-72" />}
    </Panel>
  )
}
