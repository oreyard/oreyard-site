"use client"

import { BellOff, BellRing, CircleAlert, CircleCheck, CirclePause, Pencil, Plus } from "lucide-react"
import { useState } from "react"
import { cn } from "cn"

import { RuleForm } from "@/components/admin/alerts/rule-form"
import { Empty } from "@/components/admin/empty"
import { useNow } from "@/components/admin/range-picker"
import { useAdminData } from "@/components/admin/use-admin-data"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { alertFailure, ask, ruleWords, type Alerts, type Rule, type Sent } from "@/lib/admin/alerts"
import { ago } from "@/lib/admin/website"

/** Goals and alerts → the alert rules, and every message sent or held back. */
export function AlertsSection() {
  const { data, error, reload } = useAdminData<Alerts>("/admin/api/alerts", 60_000)
  const [editing, setEditing] = useState<Rule | "new" | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const now = Math.floor(useNow().getTime() / 1000)

  if (!data) {
    if (error) return <Empty icon={BellRing} title="No alerts">{alertFailure(error)}</Empty>
    return <Skeleton className="h-64 rounded-xl" />
  }
  const metrics = new Map(data.watch.map((m) => [m.id, m]))
  const windows = new Map(data.windows.map((w) => [w.id, w.name]))
  const destinations = new Map(data.destinations.map((d) => [d.id, d.name]))

  /** On or off, straight from the list. */
  const toggle = async (rule: Rule, enabled: boolean) => {
    const { id, name, watch, send, message, destinations: to } = rule
    const answer = await ask("PUT", `/admin/api/rules/${id}`, { name, enabled, watch, send, message, destinations: to })
    setFailure(answer.error ? alertFailure(answer.error) : null)
    reload()
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-medium">Alerts</h2>
          <Button onClick={() => setEditing("new")}>
            <Plus />
            New alert
          </Button>
        </div>
        {!data.destinations.length && (
          <p className="flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-[13px] text-muted-foreground">
            <BellOff className="size-4 shrink-0" />
            <span>
              Nothing is checked or sent until there’s somewhere to send to:{" "}
              <a href="/admin/settings" className="text-foreground underline underline-offset-2">
                add a destination
              </a>
              .
            </span>
          </p>
        )}
        {failure && (
          <p className="text-[13px] text-[var(--viz-down)]" role="alert">
            {failure}
          </p>
        )}
        {data.rules.length ? (
          <ul className="divide-y rounded-xl border bg-card">
            {data.rules.map((rule) => (
              <li key={rule.id} className="flex items-center gap-3 px-4 py-3">
                <Switch checked={rule.enabled} onCheckedChange={(on) => toggle(rule, on)} aria-label={`“${rule.name}” on`} />
                <div className={cn("min-w-0 flex-1", !rule.enabled && "opacity-60")}>
                  <p className="truncate text-[14px] font-medium">{rule.name}</p>
                  <p className="truncate text-[12px] text-muted-foreground">{ruleWords(rule, metrics, windows)}</p>
                  {rule.error && (
                    <p className="mt-0.5 flex items-center gap-1 text-[12px] text-[var(--viz-down)]">
                      <CircleAlert className="size-3.5 shrink-0" />
                      <span className="truncate">Last check failed: {rule.error}</span>
                    </p>
                  )}
                </div>
                <div className="hidden shrink-0 flex-col items-end gap-1 text-[12px] text-muted-foreground sm:flex">
                  <span className="flex gap-1">
                    {(rule.destinations.length ? rule.destinations.map((id) => destinations.get(id)).filter(Boolean) : data.destinations.length ? ["Every destination"] : []).map((name) => (
                      <Badge key={name} variant="secondary" className="font-normal">
                        {name}
                      </Badge>
                    ))}
                  </span>
                  <span>{rule.sent ? `Sent ${ago(rule.sent, now)}` : "Not sent yet"}</span>
                </div>
                <Button variant="ghost" size="icon" className="size-8 shrink-0" onClick={() => setEditing(rule)} aria-label={`Change “${rule.name}”`}>
                  <Pencil />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty icon={BellRing} title="No alerts yet" />
        )}
      </section>
      <History first={data.sent} now={now} />
      <RuleForm
        key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
        rule={editing}
        alerts={data}
        close={() => setEditing(null)}
        saved={() => (setEditing(null), reload())}
      />
    </div>
  )
}

const STATUS = {
  sent: { icon: CircleCheck, name: "Sent", tone: "text-[var(--viz-up)]" },
  failed: { icon: CircleAlert, name: "Failed", tone: "text-[var(--viz-down)]" },
  held: { icon: CirclePause, name: "Held back", tone: "text-muted-foreground" },
}

/** "Why did I get this?": the numbers the rule saw, in words. */
function why(numbers: Sent["numbers"]) {
  if (!numbers) return null
  const words: string[] = []
  const n = (v: unknown) => (typeof v === "number" ? v.toLocaleString("en-US", { maximumFractionDigits: 1 }) : "–")
  if ("value" in numbers) words.push(`Was ${n(numbers.value)}`)
  if ("before" in numbers && numbers.before !== null) words.push(`the time before ${n(numbers.before)}`)
  if ("usual" in numbers) words.push(`usually ${n(numbers.usual)}`)
  if ("count" in numbers) words.push(`${n(numbers.count)} new`)
  return words.length ? words.join(", ") : null
}

/** Every message: sent, failed (with ntfy's answer) or held back (and why), newest first. */
function History({ first, now }: { first: Sent[]; now: number }) {
  const [older, setOlder] = useState<Sent[]>([])
  const [more, setMore] = useState(first.length === 50)
  const [open, setOpen] = useState<number | null>(null)
  // Older pages carry on from the oldest one shown; the newest come from the page's own refresh.
  const seen = new Set(first.map((s) => s.id))
  const all = [...first, ...older.filter((s) => !seen.has(s.id))]

  const loadMore = async () => {
    const before = all.at(-1)?.id
    if (!before) return
    const answer = await fetch(`/admin/api/sent?before=${before}`, { credentials: "same-origin", cache: "no-store" }).then((r) => r.json()).catch(() => null)
    if (!answer?.sent) return
    setOlder((list) => [...list, ...answer.sent])
    setMore(answer.more)
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[15px] font-medium">Sent</h2>
      {all.length ? (
        <ol className="divide-y rounded-xl border bg-card">
          {all.map((s) => {
            const status = STATUS[s.status]
            const reason = why(s.numbers)
            return (
              <li key={s.id}>
                <button type="button" className="flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-muted/40" onClick={() => setOpen(open === s.id ? null : s.id)} aria-expanded={open === s.id}>
                  <status.icon className={cn("mt-0.5 size-4 shrink-0", status.tone)} aria-label={status.name} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className="truncate text-[13px] font-medium">{s.title}</span>
                      {s.test && (
                        <Badge variant="outline" className="shrink-0 font-normal">
                          Test
                        </Badge>
                      )}
                    </span>
                    <span className="block truncate text-[12px] text-muted-foreground">
                      {s.rule_name}
                      {s.destination_name ? ` → ${s.destination_name}` : ""}
                      {s.error ? ` · ${s.error}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-[12px] text-muted-foreground tabular-nums">{ago(s.at, now)}</span>
                </button>
                {open === s.id && (
                  <div className="flex flex-col gap-1 px-11 pb-3 text-[12px] text-muted-foreground">
                    <p className="whitespace-pre-line text-foreground">{s.text}</p>
                    {reason && <p>{reason}.</p>}
                    <p>
                      {status.name}
                      {s.tries > 1 ? ` after ${s.tries} tries` : ""}, {new Date(s.at * 1000).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                    </p>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="rounded-xl border border-dashed px-4 py-6 text-center text-[13px] text-muted-foreground">Nothing sent yet.</p>
      )}
      {more && (
        <Button variant="outline" size="sm" className="self-center" onClick={loadMore}>
          Older
        </Button>
      )}
    </section>
  )
}
