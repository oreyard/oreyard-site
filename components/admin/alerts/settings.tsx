"use client"

import { CircleCheck, CircleDashed, GitBranch } from "lucide-react"
import { useMemo, useState } from "react"
import { cn } from "cn"

import { Destinations } from "@/components/admin/alerts/destinations"
import { Field } from "@/components/admin/goals"
import { useNow } from "@/components/admin/range-picker"
import { useAdminData } from "@/components/admin/use-admin-data"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { alertFailure, ask, type Alerts, type Settings } from "@/lib/admin/alerts"
import { ago } from "@/lib/admin/website"

/** Settings → the alerts' cards: where they go, when not to disturb, and GitHub's news. */
export function AlertCards() {
  const { data, error, reload } = useAdminData<Alerts>("/admin/api/alerts", 120_000)
  return (
    <>
      <Destinations data={data} error={error} reload={reload} />
      {data ? (
        <>
          <Calm settings={data.settings} saved={reload} />
          <GitHubHook hook={data.hook} />
        </>
      ) : (
        !error && <Skeleton className="h-48 rounded-xl" />
      )}
    </>
  )
}

/** Quiet hours, whether urgent breaks through, the daily cap, and the time zone of schedules and quiet hours. */
function Calm({ settings, saved }: { settings: Settings; saved: () => void }) {
  const [quietOn, setQuietOn] = useState(settings.quiet !== null)
  const [quiet, setQuiet] = useState(settings.quiet ?? { from: "23:00", to: "08:00" })
  const [urgent, setUrgent] = useState(settings.urgent)
  const [cap, setCap] = useState(String(settings.cap))
  const [tz, setTz] = useState(settings.tz)
  const [said, setSaid] = useState<{ ok: boolean; words: string } | null>(null)
  const zones = useMemo(() => (typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : []), [])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const answer = await ask("PUT", "/admin/api/alerts/settings", { quiet: quietOn ? quiet : null, urgent, cap: Number(cap), tz: tz.trim() })
    setSaid(answer.error ? { ok: false, words: alertFailure(answer.error) } : { ok: true, words: "Saved." })
    if (!answer.error) saved()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>When not to disturb</CardTitle>
        <CardDescription>What quiet hours hold comes afterwards, in one message.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-4 text-[14px]">
          <label className="flex items-center gap-2">
            <Switch checked={quietOn} onCheckedChange={setQuietOn} />
            Quiet hours
          </label>
          {quietOn && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="From">
                <Input type="time" value={quiet.from} onChange={(e) => setQuiet({ ...quiet, from: e.target.value })} required />
              </Field>
              <Field label="To">
                <Input type="time" value={quiet.to} onChange={(e) => setQuiet({ ...quiet, to: e.target.value })} required />
              </Field>
              <label className="col-span-2 flex items-center gap-2 text-[13px]">
                <Switch checked={urgent} onCheckedChange={setUrgent} />
                Urgent ones come anyway
              </label>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="At most a day, in all">
              <Input type="number" inputMode="numeric" min={1} max={250} value={cap} onChange={(e) => setCap(e.target.value)} required />
            </Field>
            <Field label="Time zone">
              <Input list="time-zones" value={tz} onChange={(e) => setTz(e.target.value)} required />
              <datalist id="time-zones">
                {zones.map((zone) => (
                  <option key={zone} value={zone} />
                ))}
              </datalist>
            </Field>
          </div>
          <div className="flex items-center justify-between gap-3">
            {said ? (
              <p className={cn("text-[13px]", said.ok ? "text-[var(--viz-up)]" : "text-[var(--viz-down)]")} role={said.ok ? "status" : "alert"}>
                {said.words}
              </p>
            ) : (
              <span />
            )}
            <Button type="submit">Save</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

/** Whether GitHub can tell the panel about failed runs and releases, and the last news it sent. */
function GitHubHook({ hook }: { hook: Alerts["hook"] }) {
  const now = Math.floor(useNow().getTime() / 1000)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <GitBranch className="size-4" />
          GitHub
        </CardTitle>
        <CardDescription>Failed runs and new releases, sent to /m/hook and signed with HOOK_SECRET.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2 text-[14px]">
        <p className={cn("inline-flex items-center gap-1.5", hook.set ? "text-primary" : "text-muted-foreground")}>
          {hook.set ? <CircleCheck className="size-4" /> : <CircleDashed className="size-4" />}
          {hook.set ? "Secret set" : "No secret yet: news is turned away"}
        </p>
        <p className="text-[13px] text-muted-foreground">
          {hook.last ? (
            <>
              Last:{" "}
              <a href={hook.last.url} target="_blank" rel="noreferrer" className="text-foreground underline underline-offset-2">
                {hook.last.repo} {hook.last.title}
                {hook.last.branch ? ` (${hook.last.branch})` : ""}
              </a>
              , {hook.last.kind === "released" ? "released" : "failed"} {ago(hook.last.at, now)}
            </>
          ) : (
            "Nothing yet."
          )}
        </p>
      </CardContent>
    </Card>
  )
}
