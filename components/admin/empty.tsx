import { CloudOff, RotateCw, WifiOff, type LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { failureWords } from "@/lib/admin/failure"

/** A page, or part of one, that has nothing to show yet. */
export function Empty({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex min-h-72 flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center">
      <span className="flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon className="size-5" />
      </span>
      <h2 className="text-[15px] font-medium">{title}</h2>
      {children && <p className="max-w-sm text-[13px] text-muted-foreground">{children}</p>}
      {action}
    </div>
  )
}

/** A page, or a big part of one, whose numbers didn't come: why, and a way to ask again. */
export function Failed({ error, retry }: { error: string; retry: () => void }) {
  const offline = error === "no-internet"
  return (
    <Empty
      icon={offline ? WifiOff : CloudOff}
      title={offline ? "You're offline" : "Couldn't load this"}
      action={
        <Button variant="outline" size="sm" onClick={retry}>
          <RotateCw />
          Try again
        </Button>
      }
    >
      {failureWords(error)}
    </Empty>
  )
}

/** The same inside a card: one line. */
export function FailedLine({ error, retry }: { error: string; retry?: () => void }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground" role="alert">
      {failureWords(error)}
      {retry && (
        <button type="button" onClick={retry} className="text-foreground underline underline-offset-2 hover:no-underline">
          Try again
        </button>
      )}
    </p>
  )
}

/** Numbers still shown, but the last time they were asked for, they didn't come. */
export function NotUpToDate({ error }: { error: string }) {
  return <span className="text-[12px] text-[var(--viz-down)]">Not up to date. {failureWords(error)}</span>
}
