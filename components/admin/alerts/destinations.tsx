"use client"

import { Check, Copy, KeyRound, Pencil, Plus, RefreshCw, Send } from "lucide-react"
import { useState } from "react"
import { cn } from "cn"

import { Field } from "@/components/admin/goals"
import { useAdminData } from "@/components/admin/use-admin-data"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { alertFailure, ask, randomTopic, type Alerts, type Destination } from "@/lib/admin/alerts"

/** Settings → where alerts go: ntfy topics, shown masked once saved. */
export function Destinations() {
  const { data, error, reload } = useAdminData<Alerts>("/admin/api/alerts", 120_000)
  const [editing, setEditing] = useState<Destination | "new" | null>(null)
  const [tested, setTested] = useState<Record<number, { ok: boolean; words: string }>>({})

  const test = async (d: Destination) => {
    setTested((t) => ({ ...t, [d.id]: { ok: true, words: "Sending…" } }))
    const answer = await ask<{ sent: boolean; error: string | null }>("POST", `/admin/api/destinations/${d.id}/test`)
    const ok = Boolean(answer.data?.sent)
    setTested((t) => ({ ...t, [d.id]: { ok, words: ok ? "Sent: check your phone." : (answer.data?.error ?? alertFailure(answer.error ?? "")) } }))
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Where alerts go</CardTitle>
        <CardDescription>ntfy topics. Subscribe to the same topic in the ntfy app.</CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" onClick={() => setEditing("new")} disabled={!data}>
            <Plus />
            Add
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-[14px]">
        {!data ? (
          error ? (
            <p className="text-[13px] text-[var(--viz-down)]">{alertFailure(error)}</p>
          ) : (
            <Skeleton className="h-12" />
          )
        ) : (
          <>
            {data.destinations.length ? (
              <ul className="divide-y rounded-lg border">
                {data.destinations.map((d) => (
                  <li key={d.id} className="flex flex-col gap-1 px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{d.name}</p>
                        <p className="truncate font-mono text-[12px] text-muted-foreground">
                          {d.server.replace(/^https?:\/\//, "")}/{d.topic}
                        </p>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => test(d)}>
                        <Send />
                        Test
                      </Button>
                      <Button variant="ghost" size="icon" className="size-8" aria-label={`Change “${d.name}”`} onClick={() => setEditing(d)}>
                        <Pencil />
                      </Button>
                    </div>
                    {tested[d.id] && (
                      <p className={cn("text-[12px]", tested[d.id].ok ? "text-[var(--viz-up)]" : "text-[var(--viz-down)]")} role="status">
                        {tested[d.id].words}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-muted-foreground">None yet.</p>
            )}
            <p className="flex items-center gap-2 text-[12px] text-muted-foreground">
              <KeyRound className="size-3.5" />
              ntfy.sh token: {data.token ? "set" : "not set (sends without an account)"}
            </p>
          </>
        )}
      </CardContent>
      <DestinationForm
        key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
        destination={editing}
        close={() => setEditing(null)}
        saved={() => (setEditing(null), reload())}
      />
    </Card>
  )
}

/** Adds a destination, or renames, moves or deletes one. A saved topic is never shown whole again. */
function DestinationForm({ destination, close, saved }: { destination: Destination | "new" | null; close: () => void; saved: () => void }) {
  const old = destination !== null && destination !== "new" ? destination : null
  const [name, setName] = useState(old?.name ?? "Phone")
  const [server, setServer] = useState(old?.server ?? "https://ntfy.sh")
  // A new destination starts with a topic nobody will guess; a saved one's stays unless a new one is typed.
  const [topic, setTopic] = useState(old ? "" : () => randomTopic())
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    const body = { name, server, ...(topic.trim() ? { topic: topic.trim() } : {}) }
    const answer = await ask(old ? "PUT" : "POST", old ? `/admin/api/destinations/${old.id}` : "/admin/api/destinations", body)
    setBusy(false)
    if (answer.error) setError(alertFailure(answer.error))
    else saved()
  }
  const remove = async () => {
    if (!old) return
    setBusy(true)
    const answer = await ask("DELETE", `/admin/api/destinations/${old.id}`)
    setBusy(false)
    if (answer.error && answer.error !== "not-found") setError(alertFailure(answer.error))
    else saved()
  }
  const copy = async () => {
    await navigator.clipboard.writeText(topic)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <Sheet open={destination !== null} onOpenChange={(open) => !open && close()}>
      <SheetContent className="w-full sm:max-w-md">
        <form onSubmit={submit} className="flex h-full flex-col">
          <SheetHeader>
            <SheetTitle>{old ? "Change the destination" : "New destination"}</SheetTitle>
            <SheetDescription>{old ? `Topic: ${old.topic}` : "Subscribe to this topic in the ntfy app before saving: it isn't shown whole again."}</SheetDescription>
          </SheetHeader>
          <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4">
            <Field label="Name">
              <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
            </Field>
            <Field label={old ? "New topic (optional)" : "Topic"}>
              <div className="flex gap-1.5">
                <Input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={64} pattern="[-_A-Za-z0-9]{1,64}" required={!old} className="font-mono" placeholder={old ? "Leave empty to keep it" : ""} />
                <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0" aria-label="Make a new topic" onClick={() => setTopic(randomTopic())}>
                  <RefreshCw />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0" aria-label="Copy the topic" disabled={!topic} onClick={copy}>
                  {copied ? <Check /> : <Copy />}
                </Button>
              </div>
            </Field>
            <Field label="Server">
              <Input value={server} onChange={(e) => setServer(e.target.value)} inputMode="url" />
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
              {old ? "Save" : "Add it"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
