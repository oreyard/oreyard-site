"use client"

import { Pickaxe } from "lucide-react"
import { cn } from "cn"

import { Columns, type Unit } from "@/components/admin/columns"
import { Empty } from "@/components/admin/empty"
import { BarList, ListBlock, Panel, Tile } from "@/components/admin/numbers"
import { useNow, useRange } from "@/components/admin/range-picker"
import { useAdminData } from "@/components/admin/use-admin-data"
import { WorldMap } from "@/components/admin/world-map"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  ON_OFF,
  biggest,
  byVersion,
  change,
  countryName,
  flag,
  known,
  language,
  many,
  named,
  number,
  type AppNumbers,
  type Country,
  type Summary,
} from "@/lib/admin/app"
import { inWholeDays, spanOf } from "@/lib/admin/range"

const seconds = (date: Date) => String(Math.floor(date.getTime() / 1000))
const longDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" })

/** The App page: everything the app's counter knows, for the range in the header. */
export function AppPage() {
  const { range: asked } = useRange()
  const now = useNow()
  // Days in the browser's time; the counter's days are India's. They match for the owner.
  const span = spanOf(inWholeDays(asked), now)
  const search = new URLSearchParams({ ...(span.start && { start: seconds(span.start) }), end: seconds(span.end), unit: span.unit })
  const { data, error, stale } = useAdminData<AppNumbers>(`/admin/api/app?${search}`)

  if (!data) return error ? <Failed error={error} /> : <Loading />
  if (data.since === null) {
    return (
      <Empty icon={Pickaxe} title="No PCs yet">
        The counter hasn&apos;t heard from any Oreyard.
      </Empty>
    )
  }
  return (
    <div className={cn("flex flex-col gap-4 transition-opacity", stale && "opacity-60")} aria-busy={stale}>
      <RightNow data={data} />
      <Tiles data={data} />
      <Trend data={data} />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Places data={data} />
        <div className="flex min-w-0 flex-col gap-4">
          <CameBack data={data} />
          <HowFar data={data} />
        </div>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Features data={data} />
        <Downloads data={data} />
      </div>
      <SoFar data={data} />
      <p className="px-1 text-[12px] text-muted-foreground">Counting since {longDay.format(new Date(data.since * 1000))}.</p>
      {error && <p className="px-1 text-[12px] text-[var(--viz-down)]">Not up to date: {failure(error)}</p>}
    </div>
  )
}

function failure(error: string) {
  if (error === "no-counter") return "this Worker has no link to the counter (the COUNTER binding)."
  if (error === "counter-failed") return "the counter didn't answer."
  if (error === "offline") return "no Worker answered."
  return `the Worker said “${error}”.`
}

function Failed({ error }: { error: string }) {
  return (
    <Empty icon={Pickaxe} title="No numbers">
      {failure(error)[0].toUpperCase() + failure(error).slice(1)}
    </Empty>
  )
}

function Loading() {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      <Skeleton className="h-12 rounded-xl" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-[84px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-80 rounded-xl" />
    </div>
  )
}

function RightNow({ data: { live, most } }: { data: AppNumbers }) {
  const item = (n: number, what: string) => (
    <span>
      <span className="font-medium text-foreground tabular-nums">{number(n)}</span> {what}
    </span>
  )
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border bg-card px-4 py-3 text-[13px] text-muted-foreground">
      <span className="flex items-center gap-2 font-medium text-foreground">
        <span className="relative flex size-2">
          {live.pcs > 0 && <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--viz-1)] opacity-60 motion-reduce:hidden" />}
          <span className={cn("relative inline-flex size-2 rounded-full", live.pcs > 0 ? "bg-[var(--viz-1)]" : "bg-muted-foreground/50")} />
        </span>
        Right now
      </span>
      {item(live.pcs, live.pcs === 1 ? "PC open" : "PCs open")}
      {item(live.servers, live.servers === 1 ? "world on" : "worlds on")}
      {item(live.players, live.players === 1 ? "player" : "players")}
      {item(live.lagging, "lagging")}
      <span className="ml-auto">
        Most today: {number(most.pcs ?? 0)} PCs · {number(most.servers ?? 0)} worlds · {number(most.players ?? 0)} players
      </span>
    </div>
  )
}

function Tiles({ data }: { data: AppNumbers }) {
  const { now, before, range } = data
  const days = range.days === 1 ? "The day before" : `The ${range.days} days before`
  const tile = (key: keyof Summary, label: string, show = (n: number) => number(n)) => {
    const value = now[key]
    const was = before?.[key]
    return (
      <Tile
        key={key}
        label={label}
        value={value === null ? "–" : show(value)}
        by={change(value, was)}
        before={was === null || was === undefined ? undefined : `${days}: ${show(was)}`}
      />
    )
  }
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {now.active === null ? (
        <Tile
          label="PCs a day"
          value={number(now.daily)}
          by={change(now.daily, before?.daily)}
          before={before ? `${days}: ${number(before.daily)}` : undefined}
          hint="Over this range the counter can't count each PC once: this is the average a day."
        />
      ) : (
        tile("active", "Active PCs")
      )}
      {tile("new", "New PCs")}
      {tile("started", "Worlds started")}
      {tile("joined", "Friends joined")}
      {tile("minutes", "Hours worlds ran", (minutes) => number(Math.round(minutes / 6) / 10))}
      {tile("downloads", "Downloads")}
    </div>
  )
}

const TREND: Record<Unit, { title: string; hint?: string; pcs: string }> = {
  hour: { title: "PCs by the hour", pcs: "Open" },
  day: { title: "PCs by the day", pcs: "PCs" },
  month: { title: "PCs by the month", hint: "A day, on average", pcs: "PCs a day" },
}

function Trend({ data: { chart, range } }: { data: AppNumbers }) {
  const words = TREND[range.unit]
  return (
    <Panel title={words.title} hint={words.hint}>
      <Columns
        points={chart}
        unit={range.unit}
        series={[
          { key: "pcs", label: words.pcs },
          { key: "new", label: "New" },
        ]}
        decimals={range.unit === "month"}
        height={260}
      />
    </Panel>
  )
}

/** "–" where the counter can't tell. */
const maybe = (n: number | null) => (n === null ? "–" : number(n))

function Places({ data: { places } }: { data: AppNumbers }) {
  const exact = places.every((c) => c.active !== null)
  const values = Object.fromEntries(places.map((c) => [c.country, exact ? (c.active ?? 0) : c.all]))
  const states = places
    .flatMap((c) => c.states.map((s) => ({ ...s, country: c.country })))
    .sort((a, b) => (b.active ?? 0) - (a.active ?? 0) || b.new - a.new || b.all - a.all)
  const head = (
    <TableRow>
      <TableHead>Where</TableHead>
      <TableHead className="text-right">PCs</TableHead>
      <TableHead className="text-right">New</TableHead>
      <TableHead className="text-right">All time</TableHead>
    </TableRow>
  )
  const cells = (place: Pick<Country, "active" | "new" | "all">) => (
    <>
      <TableCell className="text-right tabular-nums">{maybe(place.active)}</TableCell>
      <TableCell className="text-right tabular-nums">{number(place.new)}</TableCell>
      <TableCell className="text-right text-muted-foreground tabular-nums">{number(place.all)}</TableCell>
    </>
  )
  return (
    <Panel title="Places" hint={exact ? "PCs in this range" : "All PCs so far"}>
      <WorldMap values={values} what={exact ? "PCs in this range" : "all PCs so far"} />
      <Tabs defaultValue="countries">
        <TabsList>
          <TabsTrigger value="countries">Countries</TabsTrigger>
          <TabsTrigger value="states">States</TabsTrigger>
        </TabsList>
        <TabsContent value="countries" className="max-h-80 overflow-auto">
          <Table>
            <TableHeader>{head}</TableHeader>
            <TableBody>
              {places.map((c) => (
                <TableRow key={c.country}>
                  <TableCell>
                    {flag(c.country)} {countryName(c.country)}
                  </TableCell>
                  {cells(c)}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
        <TabsContent value="states" className="max-h-80 overflow-auto">
          <Table>
            <TableHeader>{head}</TableHeader>
            <TableBody>
              {states.map((s) => (
                <TableRow key={`${s.country}-${s.state}`}>
                  <TableCell>
                    {known(s.state)} <span className="text-muted-foreground">{flag(s.country)}</span>
                  </TableCell>
                  {cells(s)}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </Panel>
  )
}

/** Each row a share of its own whole: "3 of 8". */
function Meters({ rows }: { rows: { name: string; n: number; of: number }[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => {
        const share = row.of > 0 ? row.n / row.of : 0
        return (
          <li key={row.name} className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between gap-3 text-[13px]">
              <span>{row.name}</span>
              <span className="text-muted-foreground tabular-nums">
                {row.of > 0 ? `${number(row.n)} of ${number(row.of)}` : "–"}
                <span className="ml-2 inline-block w-9 text-right">{row.of > 0 ? `${Math.round(share * 100)}%` : ""}</span>
              </span>
            </span>
            <span className="h-1.5 overflow-hidden rounded-full bg-[var(--viz-ramp-1)]">
              <span className="block h-full rounded-full bg-[var(--viz-1)]" style={{ width: `${Math.min(1, share) * 100}%` }} />
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function CameBack({ data: { stayed } }: { data: AppNumbers }) {
  const names: Record<number, string> = { 1: "After a day", 7: "After a week", 28: "After four weeks" }
  return (
    <Panel title="Came back" hint="Of the PCs that could have by now">
      <Meters rows={stayed.map((s) => ({ name: names[s.days] ?? `After ${s.days} days`, n: s.n, of: s.of }))} />
    </Panel>
  )
}

function HowFar({ data: { steps } }: { data: AppNumbers }) {
  const opened = steps.opened ?? 0
  const rows = named(steps, [
    ["made_server", "Made a world"],
    ["started_server", "Started it"],
    ["friend_joined", "A friend joined"],
    ["from_anywhere", "Turned on From anywhere"],
  ])
  return (
    <Panel title="How far they get" hint={`Of ${many(opened, "PC")} so far`}>
      <Meters rows={rows.map((row) => ({ ...row, of: opened }))} />
    </Panel>
  )
}

function Features({ data: { events } }: { data: AppNumbers }) {
  const used = named(events, [
    ["used:friends", "Friends"],
    ["used:copy_address", "Copy address"],
    ["used:chat", "Chat"],
    ["used:backups", "Backups"],
    ["used:settings", "Settings"],
    ["used:console", "Console"],
  ]).sort((a, b) => b.n - a.n)
  const done = named(events, [
    ["server_started", "Worlds started"],
    ["world_made", "Worlds made"],
    ["world_deleted", "Worlds deleted"],
    ["friend_joined", "Friends joined"],
    ["backup_made", "Backups made"],
    ["backup_restored", "Backups restored"],
  ])
  const problems = named(events, [
    ["oreyard_crashed", "Oreyard crashed"],
    ["server_crashed", "Worlds crashed"],
    ["failed:memory", "Couldn’t start: not enough memory"],
    ["failed:port", "Couldn’t start: another server on"],
    ["failed:java", "Couldn’t start: Java"],
    ["failed:world", "Couldn’t start: damaged world"],
    ["failed:other", "Couldn’t start: something else"],
    ["not_on_list", "Friend not on the list"],
    ["anywhere_failed", "From anywhere failed"],
    ["lagged", "Worlds that lagged"],
    ["backup_failed", "Backups that failed"],
  ]).sort((a, b) => b.n - a.n)
  const troubles = problems.reduce((all, row) => all + row.n, 0)
  return (
    <Panel title="What they do">
      <Tabs defaultValue="used">
        <TabsList>
          <TabsTrigger value="used">Used</TabsTrigger>
          <TabsTrigger value="done">Done</TabsTrigger>
          <TabsTrigger value="problems">Problems{troubles > 0 && <span className="ml-1 text-[var(--viz-down)] tabular-nums">{number(troubles)}</span>}</TabsTrigger>
        </TabsList>
        <TabsContent value="used" className="pt-2">
          <BarList rows={used} />
          <p className="mt-3 text-[12px] text-muted-foreground">Each PC counts once a day.</p>
        </TabsContent>
        <TabsContent value="done" className="pt-2">
          <BarList rows={done} />
        </TabsContent>
        <TabsContent value="problems" className="pt-2">
          <BarList rows={problems.filter((row) => row.n > 0)} empty="None" />
        </TabsContent>
      </Tabs>
    </Panel>
  )
}

function Downloads({ data: { downloads, range } }: { data: AppNumbers }) {
  const figure = (label: string, n: number) => (
    <div className="flex flex-col">
      <span className="text-[12px] text-muted-foreground">{label}</span>
      <span className="text-[20px] font-semibold tabular-nums">{number(n)}</span>
    </div>
  )
  return (
    <Panel
      title="Downloads"
      hint={downloads.since ? `From GitHub, read since ${longDay.format(new Date(downloads.since * 1000))}` : "From GitHub"}
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {figure("Windows", downloads.windows)}
        {figure("Linux", downloads.linux)}
        {figure("All time", downloads.all)}
        {figure("Core, all time", downloads.core)}
      </div>
      {range.unit !== "hour" && downloads.days.length > 1 && (
        <Columns points={downloads.days} unit={range.unit} series={[{ key: "n", label: "Downloads" }]} height={160} />
      )}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Version</TableHead>
            <TableHead className="text-right">Windows</TableHead>
            <TableHead className="text-right">Linux</TableHead>
            <TableHead className="text-right">All</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {downloads.versions.slice(0, 8).map((v) => (
            <TableRow key={v.version}>
              <TableCell className="tabular-nums">{v.version}</TableCell>
              <TableCell className="text-right tabular-nums">{number(v.windows)}</TableCell>
              <TableCell className="text-right tabular-nums">{number(v.linux)}</TableCell>
              <TableCell className="text-right text-muted-foreground tabular-nums">{number(v.windows + v.linux + v.other)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Panel>
  )
}

const localHour = (at: number) => {
  const date = new Date(at * 1000)
  return date.getHours() * 60 + date.getMinutes()
}

function SoFar({ data: { totals, events, usual } }: { data: AppNumbers }) {
  const t = (field: string) => totals[field]
  const hours = [...usual].sort((a, b) => localHour(a.at) - localHour(b.at))
  return (
    <Panel title="Every PC so far" hint="How each PC and world is set up now">
      <Tabs defaultValue="pcs">
        <TabsList>
          <TabsTrigger value="pcs">PCs</TabsTrigger>
          <TabsTrigger value="worlds">Worlds</TabsTrigger>
          <TabsTrigger value="habits">Habits</TabsTrigger>
        </TabsList>
        <TabsContent value="pcs" className="grid gap-x-8 gap-y-6 pt-3 sm:grid-cols-2 xl:grid-cols-4">
          <ListBlock title="Oreyard version" rows={byVersion(t("pc.app"))} />
          <ListBlock title="System" rows={biggest(t("pc.system"))} />
          <ListBlock title="Installed as" rows={named(t("pc.package"), [["setup", "Windows setup"], ["appimage", "AppImage"], ["other", "Other"]])} />
          <ListBlock title="Servers on each PC" rows={named(t("pc.servers"), [["0", "None"], ["1", "1"], ["2", "2"], ["3+", "3 or more"]])} />
          <ListBlock title="PC’s memory" rows={named(t("pc.memory"), [["4", "4 GB or less"], ["8", "8 GB"], ["16", "16 GB"], ["32", "32 GB or more"]])} />
          <ListBlock title="Processor" rows={named(t("pc.cores"), [["1-2", "1–2 cores"], ["3-4", "3–4 cores"], ["5-8", "5–8 cores"], ["9+", "9 or more"]])} />
          <ListBlock title="Language" rows={biggest(t("pc.language"), 6, language)} />
          <ListBlock title="Internet company" rows={biggest(t("pc.company"), 6, known)} />
        </TabsContent>
        <TabsContent value="worlds" className="grid gap-x-8 gap-y-6 pt-3 sm:grid-cols-2 xl:grid-cols-4">
          <ListBlock title="Type" rows={named(t("server.kind"), [["paper", "Paper"], ["vanilla", "Vanilla"]])} />
          <ListBlock title="Minecraft version" rows={byVersion(t("server.minecraft"))} />
          <ListBlock title="Memory given" rows={named(t("server.memory"), [["1-2", "1–2 GB"], ["2-4", "2–4 GB"], ["4-8", "4–8 GB"], ["8+", "More"]])} />
          <ListBlock title="Friends on the list" rows={named(t("server.friends"), [["0", "None"], ["1-2", "1–2"], ["3-5", "3–5"], ["6+", "6 or more"]])} />
          <ListBlock title="Difficulty" rows={named(t("server.difficulty"), [["peaceful", "Peaceful"], ["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]])} />
          <ListBlock title="Game mode" rows={named(t("server.gamemode"), [["survival", "Survival"], ["creative", "Creative"], ["adventure", "Adventure"], ["spectator", "Spectator"]])} />
          <ListBlock title="World size" rows={named(t("server.size"), [["0-100", "Under 100 MB"], ["100-500", "100–500 MB"], ["500-2000", "500 MB–2 GB"], ["2000+", "Bigger"]])} />
          <ListBlock title="World’s age" rows={named(t("server.age"), [["0-7", "Under a week"], ["7-30", "1–4 weeks"], ["30-90", "1–3 months"], ["90+", "Older"]])} />
          <ListBlock title="From anywhere" rows={named(t("server.anywhere"), ON_OFF)} />
          <ListBlock title="Only friends can join" rows={named(t("server.list"), ON_OFF)} />
          <ListBlock title="PvP" rows={named(t("server.pvp"), ON_OFF)} />
          <ListBlock title="Backups after it stops" rows={named(t("server.backup"), [["if-played", "If played"], ["always", "Every time"], ["never", "Never"]])} />
          <ListBlock title="Backups kept for" rows={named(t("server.keep"), [["week", "A week"], ["two-weeks", "Two weeks"], ["month", "A month"]])} />
        </TabsContent>
        <TabsContent value="habits" className="grid gap-x-8 gap-y-6 pt-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-3">
            <h3 className="text-[13px] font-medium text-muted-foreground">PCs open at each hour, on average over the last 30 days</h3>
            <Columns points={hours} unit="hour" series={[{ key: "n", label: "PCs open" }]} height={180} decimals />
          </div>
          <ListBlock
            title="Days open in a week, in this range"
            rows={[1, 2, 3, 4, 5, 6, 7].map((n) => ({ name: many(n, "day"), n: events[`days_open:${n}`] ?? 0 }))}
          />
        </TabsContent>
      </Tabs>
    </Panel>
  )
}
