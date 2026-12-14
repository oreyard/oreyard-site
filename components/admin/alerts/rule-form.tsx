"use client"

import { ArrowDown, ArrowUp, Bell, Plus, Send as SendIcon, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { cn } from "cn"

import { Field } from "@/components/admin/goals"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import {
  NO_LIMITS,
  PRIORITY,
  WEEKDAYS,
  WHEN_NAME,
  alertFailure,
  ask,
  messageFor,
  sendFor,
  whenFor,
  windowsFor,
  type Alerts,
  type Limits,
  type Preview,
  type Rule,
  type RuleDraft,
  type Send,
  type WatchMetric,
  type When,
} from "@/lib/admin/alerts"
import { FIELD_GROUPS, OP_NAME, type Field as FilterField, type Filter, type Op } from "@/lib/admin/website"

const BLANK: RuleDraft = {
  name: "",
  enabled: true,
  watch: { metric: "site.visitors", window: "1h", filters: [], match: "all" },
  send: { when: "above", value: 10 },
  message: { ...messageFor("above"), priority: 3, tags: [], click: "", buttons: [] },
  destinations: [],
  limits: NO_LIMITS,
}

/** A small Select: a value and its choices. */
function Choose<T extends string>({ value, choices, set, label, className }: { value: T; choices: { value: T; name: string }[]; set: (next: T) => void; label?: string; className?: string }) {
  return (
    <Select value={value} onValueChange={(next) => set(next as T)}>
      <SelectTrigger className={cn("w-full", className)} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {choices.map((c) => (
          <SelectItem key={c.value} value={c.value}>
            {c.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** A number field that keeps what's typed until it's a number. */
function NumberInput({ value, set, label, min = 0, step = 1 }: { value: number | null; set: (next: number | null) => void; label: string; min?: number; step?: number }) {
  return (
    <Input
      type="number"
      inputMode="decimal"
      aria-label={label}
      min={min}
      step={step}
      value={value ?? ""}
      onChange={(e) => set(e.target.value === "" ? null : Number(e.target.value))}
    />
  )
}

/** Groups of numbers, as the Select shows them. */
function MetricSelect({ value, metrics, set, label }: { value: string; metrics: WatchMetric[]; set: (next: string) => void; label: string }) {
  const groups = [...new Set(metrics.map((m) => m.group))]
  return (
    <Select value={value} onValueChange={set}>
      <SelectTrigger className="w-full" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {groups.map((group) => (
          <SelectGroup key={group}>
            <SelectLabel>{group}</SelectLabel>
            {metrics
              .filter((m) => m.group === group)
              .map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name}
                </SelectItem>
              ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  )
}

const FIELDS = FIELD_GROUPS.flatMap((g) => g.fields)

/** The website's filters, as rows: field, how, value. */
function Filters({ filters, match, set }: { filters: Filter[]; match: "all" | "any"; set: (filters: Filter[], match: "all" | "any") => void }) {
  const change = (i: number, more: Partial<Filter>) => set(filters.map((f, j) => (j === i ? { ...f, ...more } : f)), match)
  return (
    <div className="flex flex-col gap-2">
      {filters.map((f, i) => (
        <div key={i} className="grid grid-cols-[1fr_1fr_1.3fr_auto] gap-1.5">
          <Choose<FilterField> label="Field" value={f.field} choices={FIELDS.map(([value, name]) => ({ value, name }))} set={(field) => change(i, { field })} />
          <Choose<Op> label="How" value={f.op} choices={(Object.keys(OP_NAME) as Op[]).map((value) => ({ value, name: OP_NAME[value] }))} set={(op) => change(i, { op })} />
          <Input aria-label="Value" value={f.value} maxLength={300} onChange={(e) => change(i, { value: e.target.value })} placeholder={f.field === "country" ? "IN" : ""} />
          <Button type="button" variant="ghost" size="icon" className="size-8" aria-label="Remove the filter" onClick={() => set(filters.filter((_, j) => j !== i), match)}>
            <X />
          </Button>
        </div>
      ))}
      <div className="flex items-center gap-3">
        {filters.length < 10 && (
          <Button type="button" variant="outline" size="sm" onClick={() => set([...filters, { field: "country", op: "is", value: "" }], match)}>
            <Plus />
            Add a filter
          </Button>
        )}
        {filters.length > 1 && (
          <Choose<"all" | "any">
            label="Match"
            className="w-auto"
            value={match}
            choices={[
              { value: "all", name: "All of them" },
              { value: "any", name: "Any of them" },
            ]}
            set={(next) => set(filters, next)}
          />
        )}
      </div>
    </div>
  )
}

/** The numbers a summary lists, in order. */
function SummaryNumbers({ picked, metrics, set }: { picked: string[]; metrics: WatchMetric[]; set: (next: string[]) => void }) {
  const names = new Map(metrics.map((m) => [m.id, m.name]))
  const move = (i: number, by: number) => {
    const next = [...picked]
    ;[next[i], next[i + by]] = [next[i + by], next[i]]
    set(next)
  }
  const left = metrics.filter((m) => !picked.includes(m.id))
  return (
    <div className="flex flex-col gap-1.5">
      <ol className="flex flex-col gap-1">
        {picked.map((id, i) => (
          <li key={id} className="flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[13px]">
            <span className="w-5 text-muted-foreground tabular-nums">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate">{names.get(id) ?? id}</span>
            <Button type="button" variant="ghost" size="icon" className="size-7" disabled={i === 0} aria-label={`Move ${names.get(id)} up`} onClick={() => move(i, -1)}>
              <ArrowUp />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="size-7" disabled={i === picked.length - 1} aria-label={`Move ${names.get(id)} down`} onClick={() => move(i, 1)}>
              <ArrowDown />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="size-7" disabled={picked.length === 1} aria-label={`Remove ${names.get(id)}`} onClick={() => set(picked.filter((p) => p !== id))}>
              <X />
            </Button>
          </li>
        ))}
      </ol>
      {picked.length < 12 && left.length > 0 && (
        <Select value="" onValueChange={(id) => set([...picked, id])}>
          <SelectTrigger className="w-full" aria-label="Add a number">
            <SelectValue placeholder="Add a number" />
          </SelectTrigger>
          <SelectContent>
            {left.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  )
}

/** The fields under "When to send", for the kind picked. */
function WhenFields({ send, set, metrics }: { send: Send; set: (next: Send) => void; metrics: WatchMetric[] }) {
  switch (send.when) {
    case "reaches":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Number">
            <NumberInput label="Number" min={1} value={send.target} set={(target) => set({ ...send, target: target ?? 0 })} />
          </Field>
          <Field label="Also every (optional)">
            <NumberInput label="Also every" min={1} value={send.step} set={(step) => set({ ...send, step })} />
          </Field>
          <label className="flex items-center gap-2 text-[13px] sm:col-span-2">
            <Switch checked={send.again} onCheckedChange={(again) => set({ ...send, again })} />
            Again after it falls back below
          </label>
        </div>
      )
    case "above":
    case "below":
      return (
        <Field label="Number">
          <NumberInput label="Number" step={0.1} value={send.value} set={(value) => set({ ...send, value: value ?? 0 })} />
        </Field>
      )
    case "usual":
      return (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Direction">
            <Choose<"above" | "below">
              value={send.direction}
              choices={[
                { value: "above", name: "Above usual" },
                { value: "below", name: "Below usual" },
              ]}
              set={(direction) => set({ ...send, direction })}
            />
          </Field>
          <Field label="By (%)">
            <NumberInput label="By percent" min={1} value={send.percent} set={(percent) => set({ ...send, percent: percent ?? 0 })} />
          </Field>
          <Field label="Against the last (days)">
            <NumberInput label="Days before" min={1} value={send.days} set={(days) => set({ ...send, days: days ?? 0 })} />
          </Field>
          <Field label="Only when at least">
            <NumberInput label="At least" value={send.least} set={(least) => set({ ...send, least: least ?? 0 })} />
          </Field>
        </div>
      )
    case "each":
      return null
    case "schedule":
      return (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Every">
              <Choose<"day" | "week" | "month">
                value={send.every}
                choices={[
                  { value: "day", name: "Day" },
                  { value: "week", name: "Week" },
                  { value: "month", name: "Month" },
                ]}
                set={(every) => set({ ...send, every })}
              />
            </Field>
            {send.every === "week" && (
              <Field label="On">
                <Choose value={String(send.weekday)} choices={WEEKDAYS.map((name, i) => ({ value: String(i), name }))} set={(day) => set({ ...send, weekday: Number(day) })} />
              </Field>
            )}
            {send.every === "month" && (
              <Field label="On day">
                <NumberInput label="Day of the month" min={1} value={send.monthday} set={(monthday) => set({ ...send, monthday: monthday ?? 1 })} />
              </Field>
            )}
            <Field label="At (India)">
              <Input type="time" value={send.time} onChange={(e) => set({ ...send, time: e.target.value })} required />
            </Field>
          </div>
          <Field label="Numbers">
            <SummaryNumbers picked={send.metrics} metrics={metrics} set={(next) => set({ ...send, metrics: next })} />
          </Field>
        </div>
      )
  }
}

const textareaClass =
  "min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"

/** What ntfy shows on the phone: the message with today's numbers in it. */
function PreviewCard({ preview, error, priority }: { preview: Preview | null; error: string | null; priority: number }) {
  return (
    <div className="rounded-xl border bg-muted/40 p-3" aria-live="polite">
      <div className="flex gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--viz-1)] text-[var(--background)]">
          <Bell className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          {preview ? (
            <>
              <p className="flex items-baseline justify-between gap-2 text-[13px] font-semibold">
                <span className="min-w-0 break-words">{preview.title}</span>
                <span className="shrink-0 text-[11px] font-normal text-muted-foreground">{PRIORITY.find((p) => p.value === priority)?.name.split(" ")[0]}</span>
              </p>
              <p className="mt-0.5 text-[13px] break-words whitespace-pre-line text-muted-foreground">{preview.text}</p>
              {preview.buttons.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {preview.buttons.map((b, i) => (
                    <span key={i} className="rounded-md border bg-background px-2 py-0.5 text-[12px]">
                      {b.label}
                    </span>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-[13px] text-muted-foreground">{error ? alertFailure(error) : "…"}</p>
          )}
        </div>
      </div>
    </div>
  )
}

/** Makes an alert rule, or changes, tests or deletes one, in a panel from the side. */
export function RuleForm({ rule, alerts, close, saved }: { rule: Rule | "new" | null; alerts: Alerts; close: () => void; saved: () => void }) {
  const old = rule !== null && rule !== "new" ? rule : null
  const [draft, setDraft] = useState<RuleDraft>(
    old ? { name: old.name, enabled: old.enabled, watch: old.watch, send: old.send, message: old.message, destinations: old.destinations, limits: old.limits } : BLANK,
  )
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [preview, setPreview] = useState<{ for: string; preview: Preview | null; error: string | null } | null>(null)
  const text = useRef<HTMLTextAreaElement>(null)

  const metrics = new Map(alerts.watch.map((m) => [m.id, m]))
  const windows = new Map(alerts.windows.map((w) => [w.id, w.name]))
  const metric = metrics.get(draft.watch.metric)
  const set = (more: Partial<RuleDraft>) => setDraft((d) => ({ ...d, ...more }))
  const setMessage = (more: Partial<RuleDraft["message"]>) => setDraft((d) => ({ ...d, message: { ...d.message, ...more } }))

  /** A new number or "when": keeps what still fits, and the window and filters it can't have go. */
  const reshape = (metricId: string, when: When) => {
    const next = metrics.get(metricId)
    const whens = whenFor(next)
    const fits = whens.includes(when) ? when : whens.includes(draft.send.when) ? draft.send.when : "above"
    const allowed = windowsFor(next, fits)
    const window = allowed.includes(draft.watch.window) ? draft.watch.window : allowed[0]
    const send = fits === draft.send.when ? draft.send : sendFor(fits, draft.send)
    // A message still as it started for the old "when" follows to the new one.
    const startedAs = messageFor(draft.send.when)
    const message = draft.message.title === startedAs.title && draft.message.text === startedAs.text ? { ...draft.message, ...messageFor(fits) } : draft.message
    set({ watch: { ...draft.watch, metric: metricId, window, filters: next?.filters ? draft.watch.filters : [] }, send, message })
  }

  // Half-typed tags ("tada, ") don't count.
  const clean = { ...draft, name: draft.name.trim(), message: { ...draft.message, tags: draft.message.tags.filter(Boolean) } }
  const body = () => ({ ...clean, id: old?.id })
  const key = JSON.stringify({ ...clean, name: "" })
  const name = clean.name

  // The preview: asked again 700 ms after the last change.
  useEffect(() => {
    if (rule === null) return
    const stop = new AbortController()
    const timer = setTimeout(async () => {
      const answer = await ask<Preview>("POST", "/admin/api/rules/preview", { ...JSON.parse(key), name: name || "Alert" })
      if (!stop.signal.aborted) setPreview({ for: key, preview: answer.data ?? null, error: answer.error ?? null })
    }, 700)
    return () => {
      stop.abort()
      clearTimeout(timer)
    }
  }, [key, rule, name])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    const answer = await ask(old ? "PUT" : "POST", old ? `/admin/api/rules/${old.id}` : "/admin/api/rules", body())
    setBusy(false)
    if (answer.error) setError(alertFailure(answer.error))
    else saved()
  }
  const test = async () => {
    setBusy(true)
    setError(null)
    setNote(null)
    const answer = await ask<{ sent: { destination?: string; status: string; error: string | null }[] }>("POST", "/admin/api/rules/test", body())
    setBusy(false)
    if (answer.error) return setError(alertFailure(answer.error))
    const results = answer.data?.sent ?? []
    const failed = results.filter((r) => r.status !== "sent")
    if (!failed.length) setNote(`Sent to ${results.map((r) => r.destination).join(", ")}.`)
    else setError(failed.map((r) => `${r.destination ? `${r.destination}: ` : ""}${r.error}`).join(" · "))
  }
  const remove = async () => {
    if (!old) return
    setBusy(true)
    const answer = await ask("DELETE", `/admin/api/rules/${old.id}`)
    setBusy(false)
    if (answer.error && answer.error !== "not-found") setError(alertFailure(answer.error))
    else saved()
  }
  /** Puts a fill-in where the text's cursor is. */
  const fill = (name: string) => {
    const box = text.current
    const word = `{${name}}`
    if (!box) return setMessage({ text: `${draft.message.text}${word}` })
    const start = box.selectionStart ?? draft.message.text.length
    const end = box.selectionEnd ?? start
    setMessage({ text: draft.message.text.slice(0, start) + word + draft.message.text.slice(end) })
    requestAnimationFrame(() => {
      box.focus()
      box.setSelectionRange(start + word.length, start + word.length)
    })
  }

  const whens = whenFor(metric)
  const allowedWindows = windowsFor(metric, draft.send.when)

  return (
    <Sheet open={rule !== null} onOpenChange={(open) => !open && close()}>
      <SheetContent className="w-full sm:max-w-xl">
        <form onSubmit={submit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{old ? "Change the alert" : "New alert"}</SheetTitle>
            <SheetDescription>A number to watch, and when to tell your phone.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 pb-4">
            <div className="flex items-end gap-3">
              <Field label="Name">
                <Input value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="Visitor spike" maxLength={80} required autoFocus={!old} />
              </Field>
              <label className="flex h-8 items-center gap-2 text-[13px]">
                <Switch checked={draft.enabled} onCheckedChange={(enabled) => set({ enabled })} aria-label="On" />
                On
              </label>
            </div>

            <Part title="What to watch">
              <Field label={draft.send.when === "schedule" ? "Counted over" : "Number"}>
                {draft.send.when === "schedule" ? (
                  <Choose value={draft.watch.window} choices={allowedWindows.map((w) => ({ value: w, name: capital(windows.get(w) ?? w) }))} set={(window) => set({ watch: { ...draft.watch, window } })} />
                ) : (
                  <MetricSelect label="Number" value={draft.watch.metric} metrics={alerts.watch} set={(id) => reshape(id, draft.send.when)} />
                )}
              </Field>
              {draft.send.when !== "schedule" && allowedWindows.length > 1 && (
                <Field label="Over">
                  <Choose value={draft.watch.window} choices={allowedWindows.map((w) => ({ value: w, name: capital(windows.get(w) ?? w) }))} set={(window) => set({ watch: { ...draft.watch, window } })} />
                </Field>
              )}
              {metric?.filters && draft.send.when !== "schedule" && (
                <Field label="Only (optional)">
                  <Filters filters={draft.watch.filters} match={draft.watch.match} set={(filters, match) => set({ watch: { ...draft.watch, filters, match } })} />
                </Field>
              )}
            </Part>

            <Part title="When to send">
              <Choose<When> label="When" value={draft.send.when} choices={whens.map((w) => ({ value: w, name: WHEN_NAME[w] }))} set={(when) => reshape(draft.watch.metric, when)} />
              <WhenFields send={draft.send} metrics={alerts.watch} set={(send) => set({ send })} />
            </Part>

            <Part title="The message">
              <Field label="Title">
                <Input value={draft.message.title} maxLength={200} onChange={(e) => setMessage({ title: e.target.value })} required />
              </Field>
              <Field label="Text">
                <textarea ref={text} className={textareaClass} value={draft.message.text} maxLength={2000} onChange={(e) => setMessage({ text: e.target.value })} required />
              </Field>
              <div className="flex flex-wrap gap-1" aria-label="Fill-ins">
                {alerts.fillIns.map((name) => (
                  <button key={name} type="button" onClick={() => fill(name)} className="rounded-md border px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground">
                    {`{${name}}`}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Priority">
                  <Choose value={String(draft.message.priority)} choices={PRIORITY.map((p) => ({ value: String(p.value), name: p.name }))} set={(p) => setMessage({ priority: Number(p) })} />
                </Field>
                <Field label="Tags (emoji)">
                  <Input
                    value={draft.message.tags.join(", ")}
                    placeholder="tada, warning"
                    onChange={(e) =>
                      setMessage({
                        tags: e.target.value
                          .split(",")
                          .map((t) => t.trim().toLowerCase())
                          .filter((t, i, all) => t || i === all.length - 1),
                      })
                    }
                    onBlur={() => setMessage({ tags: draft.message.tags.filter(Boolean) })}
                  />
                </Field>
              </div>
              <Field label="Tapping it opens">
                <Input value={draft.message.click} placeholder="{link} (this panel's page for it)" onChange={(e) => setMessage({ click: e.target.value.trim() })} />
              </Field>
              <Field label="Buttons">
                <div className="flex flex-col gap-1.5">
                  {draft.message.buttons.map((b, i) => (
                    <div key={i} className="grid grid-cols-[1fr_1.6fr_auto] gap-1.5">
                      <Input aria-label="Button name" value={b.label} maxLength={40} onChange={(e) => setMessage({ buttons: draft.message.buttons.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                      <Input aria-label="Button link" value={b.url} onChange={(e) => setMessage({ buttons: draft.message.buttons.map((x, j) => (j === i ? { ...x, url: e.target.value.trim() } : x)) })} />
                      <Button type="button" variant="ghost" size="icon" className="size-8" aria-label="Remove the button" onClick={() => setMessage({ buttons: draft.message.buttons.filter((_, j) => j !== i) })}>
                        <X />
                      </Button>
                    </div>
                  ))}
                  {draft.message.buttons.length < 3 && (
                    <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => setMessage({ buttons: [...draft.message.buttons, { label: "Open panel", url: "{link}" }] })}>
                      <Plus />
                      Add a button
                    </Button>
                  )}
                </div>
              </Field>
            </Part>

            <Part title="Not too often">
              <LimitFields limits={draft.limits} set={(limits) => set({ limits })} general={alerts.settings.quiet} />
            </Part>

            <Part title="Where to">
              {alerts.destinations.length ? (
                <div className="flex flex-col gap-1.5">
                  {alerts.destinations.map((d) => (
                    <label key={d.id} className="flex items-center gap-2 text-[13px]">
                      <input
                        type="checkbox"
                        className="size-4 accent-[var(--viz-1)]"
                        checked={draft.destinations.includes(d.id)}
                        onChange={(e) => set({ destinations: e.target.checked ? [...draft.destinations, d.id] : draft.destinations.filter((x) => x !== d.id) })}
                      />
                      {d.name}
                      <span className="font-mono text-[11px] text-muted-foreground">{d.topic}</span>
                    </label>
                  ))}
                  {draft.destinations.length === 0 && <p className="text-[12px] text-muted-foreground">None ticked: every destination.</p>}
                </div>
              ) : (
                <p className="text-[13px] text-muted-foreground">
                  No destination yet: add one in{" "}
                  <a href="/admin/settings" className="underline underline-offset-2">
                    Settings
                  </a>
                  .
                </p>
              )}
            </Part>

            <Part title="Preview, with today's numbers">
              <div className={cn("transition-opacity", preview && preview.for !== key && "opacity-60")}>
                <PreviewCard preview={preview?.preview ?? null} error={preview?.error ?? null} priority={draft.message.priority} />
              </div>
            </Part>
          </div>
          {(error || note) && (
            <p className={cn("border-t px-4 pt-3 text-[13px]", error ? "text-[var(--viz-down)]" : "text-[var(--viz-up)]")} role={error ? "alert" : "status"}>
              {error ?? note}
            </p>
          )}
          <SheetFooter className={cn("flex-row flex-wrap items-center justify-between gap-2", !(error || note) && "border-t")}>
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
            <span className="flex items-center gap-2">
              <Button type="button" variant="outline" disabled={busy || !alerts.destinations.length} onClick={test}>
                <SendIcon />
                Send a test now
              </Button>
              <Button type="submit" disabled={busy}>
                {old ? "Save" : "Make the alert"}
              </Button>
            </span>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}

/** At most so many an hour and a day, a cool-down, and which quiet hours the rule keeps. */
function LimitFields({ limits, set, general }: { limits: Limits; set: (next: Limits) => void; general: Alerts["settings"]["quiet"] }) {
  const quiet = typeof limits.quiet === "object" ? "own" : limits.quiet
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-3">
        <Field label="At most, an hour">
          <NumberInput label="At most an hour" min={1} value={limits.hour} set={(hour) => set({ ...limits, hour })} />
        </Field>
        <Field label="At most, a day">
          <NumberInput label="At most a day" min={1} value={limits.day} set={(day) => set({ ...limits, day })} />
        </Field>
        <Field label="Not again for (h)">
          <NumberInput label="Not again for hours" min={0.25} step={0.25} value={limits.cooldown} set={(cooldown) => set({ ...limits, cooldown })} />
        </Field>
      </div>
      <Field label="Quiet hours">
        <Choose<"default" | "never" | "own">
          value={quiet}
          choices={[
            { value: "default", name: general ? `Like the rest (${general.from}–${general.to})` : "Like the rest (none set)" },
            { value: "never", name: "Send any time" },
            { value: "own", name: "Its own" },
          ]}
          set={(next) => set({ ...limits, quiet: next === "own" ? (general ?? { from: "23:00", to: "08:00" }) : next })}
        />
      </Field>
      {typeof limits.quiet === "object" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="From">
            <Input type="time" value={limits.quiet.from} onChange={(e) => set({ ...limits, quiet: { ...(limits.quiet as { from: string; to: string }), from: e.target.value } })} required />
          </Field>
          <Field label="To">
            <Input type="time" value={limits.quiet.to} onChange={(e) => set({ ...limits, quiet: { ...(limits.quiet as { from: string; to: string }), to: e.target.value } })} required />
          </Field>
        </div>
      )}
    </div>
  )
}

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[12px] font-medium tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  )
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
