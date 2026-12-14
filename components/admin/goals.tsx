"use client"

import { Check, Pencil, Plus, Target } from "lucide-react"
import { useState } from "react"
import { cn } from "cn"

import { Empty } from "@/components/admin/empty"
import { Change } from "@/components/admin/numbers"
import { useAdminData } from "@/components/admin/use-admin-data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { change, number } from "@/lib/admin/app"
import { dayWords, over, save, saveFailure, type Goal, type GoalDraft, type Metric } from "@/lib/admin/goals"

const shortDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" })

/** Where a goal stands: the number, a bar to the target, and the time left. */
export function GoalCard({ goal, metric, action }: { goal: Goal; metric?: Metric; action?: React.ReactNode }) {
  const there = goal.value !== null && goal.value >= goal.target
  const share = goal.value === null ? 0 : Math.min(1, goal.value / goal.target)
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 sm:p-5",
        there && "border-[color-mix(in_oklab,var(--viz-1)_45%,transparent)] shadow-[0_0_24px_-12px_var(--viz-1)]",
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-[14px] font-medium">{goal.name}</h3>
          <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
            {metric?.name ?? goal.metric} {over(goal.days)}
          </p>
        </div>
        {action}
      </header>
      <div className="flex items-baseline gap-2">
        <span className="text-[28px] leading-none font-semibold tracking-tight tabular-nums">{goal.value === null ? "–" : number(goal.value)}</span>
        <span className="text-[14px] text-muted-foreground tabular-nums">of {number(goal.target)}</span>
        {goal.days !== null && <Change by={change(goal.value, goal.before)} before={goal.before === null ? undefined : `The ${goal.days} days before: ${number(goal.before)}`} />}
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-[var(--viz-ramp-1)]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={goal.target}
        aria-valuenow={goal.value ?? 0}
        aria-label={`${goal.name}: ${goal.value ?? 0} of ${goal.target}`}
      >
        <span className="block h-full rounded-full bg-[var(--viz-1)] transition-[width] duration-700" style={{ width: `${share * 100}%` }} />
      </div>
      <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
        <span className={cn("inline-flex items-center gap-1", there && "text-[var(--viz-up)]")}>
          {there && <Check className="size-3.5" />}
          {stand(goal, there)}
        </span>
        <span className="tabular-nums">{Math.round(share * 100)}%</span>
      </p>
      {goal.error && <p className="text-[12px] text-[var(--viz-down)]">Not counted: {goal.error === "no-counter" ? "no link to the app's counter." : "it didn't answer."}</p>}
    </section>
  )
}

/** Reached, the days left, or missed. */
function stand(goal: Goal, there: boolean) {
  const since = goal.reached === null ? "" : ` since ${shortDay.format(new Date(goal.reached * 1000))}`
  if (there) return `There${since}`
  const was = goal.reached === null ? "" : `Reached ${shortDay.format(new Date(goal.reached * 1000))}, below it now. `
  if (goal.left === null || goal.deadline === null) return `${was}${number(goal.target - (goal.value ?? 0))} to go`
  if (goal.left < 0) return `${was}Missed ${dayWords(goal.deadline)}`
  if (goal.left === 0) return `${was}Last day`
  return `${was}${goal.left === 1 ? "1 day" : `${number(goal.left)} days`} left, by ${dayWords(goal.deadline)}`
}

/** The Goals page: every goal, to make, change or delete. */
export function GoalsPage() {
  const { data, error, reload } = useAdminData<{ metrics: Metric[]; goals: Goal[] }>("/admin/api/goals", 60_000)
  const [editing, setEditing] = useState<Goal | "new" | null>(null)
  if (!data) {
    if (error) return <Empty icon={Target} title="No goals">{saveFailure(error)}</Empty>
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-44 rounded-xl" />
        ))}
      </div>
    )
  }
  const metrics = new Map(data.metrics.map((m) => [m.id, m]))
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-medium">Goals</h2>
        <Button onClick={() => setEditing("new")}>
          <Plus />
          New goal
        </Button>
      </div>
      {data.goals.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              metric={metrics.get(goal.metric)}
              action={
                <Button variant="ghost" size="icon" className="size-8" onClick={() => setEditing(goal)} aria-label={`Change “${goal.name}”`}>
                  <Pencil />
                </Button>
              }
            />
          ))}
        </div>
      ) : (
        <Empty icon={Target} title="No goals yet" />
      )}
      <GoalForm
        key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
        goal={editing}
        metrics={data.metrics}
        close={() => setEditing(null)}
        saved={() => (setEditing(null), reload())}
      />
    </div>
  )
}

/** "Over": the windows a goal can count over. */
const WINDOWS: { days: number | null; name: string }[] = [
  { days: 1, name: "Today" },
  { days: 7, name: "The last 7 days" },
  { days: 14, name: "The last 14 days" },
  { days: 30, name: "The last 30 days" },
  { days: 90, name: "The last 90 days" },
  { days: null, name: "Everything so far" },
]
const windowKey = (days: number | null) => (days === null ? "all" : String(days))

const BLANK: GoalDraft = { name: "", metric: "app.active", days: 7, target: 20, deadline: null }

/** Makes a goal, or changes or deletes one, in a panel from the side. */
function GoalForm({ goal, metrics, close, saved }: { goal: Goal | "new" | null; metrics: Metric[]; close: () => void; saved: () => void }) {
  const old = goal !== null && goal !== "new" ? goal : null
  const [draft, setDraft] = useState<GoalDraft>(old ? { name: old.name, metric: old.metric, days: old.days, target: old.target, deadline: old.deadline } : BLANK)
  const [target, setTarget] = useState(String(draft.target))
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const metric = metrics.find((m) => m.id === draft.metric)
  const windows = WINDOWS.filter((w) => w.days === null || metric?.most === null || metric?.most === undefined || w.days <= metric.most)
  const set = (more: Partial<GoalDraft>) => setDraft((d) => ({ ...d, ...more }))
  const groups = ["App", "Website"].map((group) => ({ group, metrics: metrics.filter((m) => m.group === group) }))

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    const body = { ...draft, name: draft.name.trim(), target: Number(target) }
    const failed = await save(old ? "PUT" : "POST", old ? `/admin/api/goals/${old.id}` : "/admin/api/goals", body)
    setBusy(false)
    if (failed) setError(saveFailure(failed))
    else saved()
  }
  const remove = async () => {
    if (!old) return
    setBusy(true)
    const failed = await save("DELETE", `/admin/api/goals/${old.id}`)
    setBusy(false)
    if (failed && failed !== "not-found") setError(saveFailure(failed))
    else saved()
  }

  return (
    <Sheet open={goal !== null} onOpenChange={(open) => !open && close()}>
      <SheetContent className="w-full sm:max-w-md">
        <form onSubmit={submit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{old ? "Change the goal" : "New goal"}</SheetTitle>
            <SheetDescription>A number to reach, and by when.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4">
            <Field label="Name">
              <Input value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="20 PCs this week" maxLength={80} required autoFocus />
            </Field>
            <Field label="What to count">
              <Select
                value={draft.metric}
                onValueChange={(next) => {
                  const most = metrics.find((m) => m.id === next)?.most
                  set({ metric: next, days: most && draft.days !== null && draft.days > most ? 7 : draft.days })
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((g) => (
                    <SelectGroup key={g.group}>
                      <SelectLabel>{g.group}</SelectLabel>
                      {g.metrics.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Over">
              <Select value={windowKey(draft.days)} onValueChange={(next) => set({ days: next === "all" ? null : Number(next) })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {/* An odd number of days (from an older goal) stays choosable. */}
                  {[...windows, ...(windows.some((w) => w.days === draft.days) ? [] : [{ days: draft.days, name: `The last ${draft.days} days` }])].map((w) => (
                    <SelectItem key={windowKey(w.days)} value={windowKey(w.days)}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Target">
              <Input type="number" inputMode="numeric" min={1} step={1} value={target} onChange={(e) => setTarget(e.target.value)} required />
            </Field>
            <Field label="By (optional)">
              <div className="flex gap-2">
                <Input type="date" value={draft.deadline ?? ""} onChange={(e) => set({ deadline: e.target.value || null })} />
                {draft.deadline && (
                  <Button type="button" variant="ghost" onClick={() => set({ deadline: null })}>
                    No date
                  </Button>
                )}
              </div>
            </Field>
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
              {old ? "Save" : "Make the goal"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium">{label}</span>
      {children}
    </label>
  )
}
