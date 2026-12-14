"use client"

import { ArrowDown, FileText, Filter, Pencil, Plus, X, Zap } from "lucide-react"
import { useState } from "react"
import { cn } from "cn"

import { Field } from "@/components/admin/goals"
import { Empty } from "@/components/admin/empty"
import { Panel } from "@/components/admin/numbers"
import { failure, useWebsite } from "@/components/admin/website/data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { number } from "@/lib/admin/app"
import { save, saveFailure, type Funnel, type FunnelDraft, type FunnelStep } from "@/lib/admin/goals"
import { percent } from "@/lib/admin/website"

/** The site's events (ANALYTICS.md), offered as steps. */
const EVENT_NAMES = ["download", "outbound", "click", "demo-task", "demo-done", "faq-open", "copy", "invite-help", "scroll", "not-found"]

/** Every funnel, counted for the range and filters: how many visits took each step, in order. */
export function WebsiteFunnels() {
  const { data, error, stale, reload } = useWebsite<{ funnels: Funnel[] }>("funnels")
  const [editing, setEditing] = useState<Funnel | "new" | null>(null)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-muted-foreground">Steps a visit takes, in order</p>
        <Button onClick={() => setEditing("new")}>
          <Plus />
          New funnel
        </Button>
      </div>
      {!data ? (
        error ? (
          <Empty icon={Filter} title="No numbers">{failure(error)}</Empty>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            <Skeleton className="h-56 rounded-xl" />
            <Skeleton className="h-56 rounded-xl" />
          </div>
        )
      ) : data.funnels.length ? (
        <div className={cn("grid gap-4 transition-opacity xl:grid-cols-2", stale && "opacity-60")}>
          {data.funnels.map((funnel) => (
            <FunnelCard key={funnel.id} funnel={funnel} edit={() => setEditing(funnel)} />
          ))}
        </div>
      ) : (
        <Empty icon={Filter} title="No funnels yet" />
      )}
      <FunnelForm key={editing === null ? "closed" : editing === "new" ? "new" : editing.id} funnel={editing} close={() => setEditing(null)} saved={() => (setEditing(null), reload())} />
    </div>
  )
}

function StepName({ step }: { step: FunnelStep }) {
  const Icon = step.type === "page" ? FileText : Zap
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Icon className={cn("size-3.5 shrink-0", step.type === "event" ? "text-[var(--viz-1)]" : "text-muted-foreground")} />
      <span className={cn("truncate", step.type === "page" && "font-mono text-[12px]")}>{step.value}</span>
    </span>
  )
}

function FunnelCard({ funnel, edit }: { funnel: Funnel; edit: () => void }) {
  const first = funnel.counts[0] ?? 0
  const last = funnel.counts.at(-1) ?? 0
  return (
    <Panel
      title={funnel.name}
      hint={first ? `${percent(last, first)} of the visits that started got to the end` : "No visits started it in this range"}
      action={
        <Button variant="ghost" size="icon" className="size-8" onClick={edit} aria-label={`Change “${funnel.name}”`}>
          <Pencil />
        </Button>
      }
    >
      <ol className="flex flex-col">
        {funnel.steps.map((step, i) => {
          const n = funnel.counts[i] ?? 0
          const before = i === 0 ? null : (funnel.counts[i - 1] ?? 0)
          return (
            <li key={i} className="flex flex-col">
              {before !== null && (
                <span className="flex items-center gap-1.5 py-1.5 pl-1 text-[12px] text-muted-foreground">
                  <ArrowDown className="size-3" />
                  {before ? `${percent(n, before)} went on, ${number(before - n)} didn't` : "–"}
                </span>
              )}
              <div className="flex flex-col gap-1.5">
                <span className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="w-4 shrink-0 text-[12px] text-muted-foreground tabular-nums">{i + 1}</span>
                    <StepName step={step} />
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {number(n)}
                    <span className="ml-2 inline-block w-10 text-right text-muted-foreground">{percent(n, first)}</span>
                  </span>
                </span>
                <span className="ml-6 h-2 overflow-hidden rounded-full bg-[var(--viz-none)]">
                  <span className="block h-full rounded-full bg-[var(--viz-1)]" style={{ width: `${first ? (n / first) * 100 : 0}%` }} />
                </span>
              </div>
            </li>
          )
        })}
      </ol>
    </Panel>
  )
}

const BLANK: FunnelDraft = { name: "", steps: [{ type: "page", value: "/" }, { type: "event", value: "download" }] }

function FunnelForm({ funnel, close, saved }: { funnel: Funnel | "new" | null; close: () => void; saved: () => void }) {
  const old = funnel !== null && funnel !== "new" ? funnel : null
  const [draft, setDraft] = useState<FunnelDraft>(old ? { name: old.name, steps: old.steps } : BLANK)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const setStep = (i: number, step: Partial<FunnelStep>) => setDraft((d) => ({ ...d, steps: d.steps.map((s, j) => (j === i ? { ...s, ...step } : s)) }))

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    const body = { name: draft.name.trim(), steps: draft.steps.map((s) => ({ ...s, value: s.value.trim() })) }
    const failed = await save(old ? "PUT" : "POST", old ? `/admin/api/funnels/${old.id}` : "/admin/api/funnels", body)
    setBusy(false)
    if (failed) setError(saveFailure(failed))
    else saved()
  }
  const remove = async () => {
    if (!old) return
    setBusy(true)
    const failed = await save("DELETE", `/admin/api/funnels/${old.id}`)
    setBusy(false)
    if (failed && failed !== "not-found") setError(saveFailure(failed))
    else saved()
  }

  return (
    <Sheet open={funnel !== null} onOpenChange={(open) => !open && close()}>
      <SheetContent className="w-full sm:max-w-md">
        <form onSubmit={submit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{old ? "Change the funnel" : "New funnel"}</SheetTitle>
            <SheetDescription>Steps in one visit, in order. A page ending in * is every page that starts so.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4">
            <Field label="Name">
              <Input value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} placeholder="Guides to download" maxLength={80} required autoFocus />
            </Field>
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-medium">Steps</span>
              <datalist id="funnel-events">
                {EVENT_NAMES.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              {draft.steps.map((step, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-4 shrink-0 text-[12px] text-muted-foreground tabular-nums">{i + 1}</span>
                  <Select value={step.type} onValueChange={(type) => setStep(i, { type: type as FunnelStep["type"], value: type === "page" ? "/" : "download" })}>
                    <SelectTrigger className="w-24 shrink-0" aria-label={`Step ${i + 1}: page or event`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="page">Page</SelectItem>
                      <SelectItem value="event">Event</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    value={step.value}
                    onChange={(e) => setStep(i, { value: e.target.value })}
                    list={step.type === "event" ? "funnel-events" : undefined}
                    className={cn(step.type === "page" && "font-mono text-[13px]")}
                    aria-label={`Step ${i + 1}`}
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0"
                    disabled={draft.steps.length <= 2}
                    onClick={() => setDraft((d) => ({ ...d, steps: d.steps.filter((_, j) => j !== i) }))}
                    aria-label={`Remove step ${i + 1}`}
                  >
                    <X />
                  </Button>
                </div>
              ))}
              {draft.steps.length < 8 && (
                <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => setDraft((d) => ({ ...d, steps: [...d.steps, { type: "page", value: "/" }] }))}>
                  <Plus />
                  Add a step
                </Button>
              )}
            </div>
            {error && (
              <p className="text-[13px] text-[var(--viz-down)]" role="alert">
                {error}
              </p>
            )}
          </div>
          <SheetFooter className="flex-row items-center justify-between gap-2">
            {old ? (
              deleting ? (
                <span className="flex items-center gap-2">
                  <Button type="button" variant="destructive" disabled={busy} onClick={remove}>
                    Delete it
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setDeleting(false)}>
                    Keep
                  </Button>
                </span>
              ) : (
                <Button type="button" variant="ghost" className="text-muted-foreground" onClick={() => setDeleting(true)}>
                  Delete
                </Button>
              )
            ) : (
              <span />
            )}
            <Button type="submit" disabled={busy}>
              {old ? "Save" : "Make the funnel"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
