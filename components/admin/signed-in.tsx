"use client"

import { CircleCheck, CircleX, LogOut } from "lucide-react"

import { useSession } from "@/components/admin/session"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { SIGN_OUT } from "@/lib/admin/nav"

/** Settings → who you are, as the Worker checked it. Who may come in is set in Cloudflare Zero Trust. */
export function SignedIn() {
  const { session } = useSession()
  const email = session.state === "in" ? session.email : null
  return (
    <Card>
      <CardHeader>
        <CardTitle>Signed in</CardTitle>
        <CardDescription>Who may come in is set in Cloudflare Zero Trust, and in ADMIN_EMAILS.</CardDescription>
        {email && (
          <CardAction>
            <Button asChild variant="outline" size="sm">
              <a href={SIGN_OUT}>
                <LogOut />
                Sign out
              </a>
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="grid gap-3 text-[14px]">
        <Row label="Email">{session.state === "loading" ? <Skeleton className="h-4 w-48" /> : (email ?? "—")}</Row>
        <Row label="Sign-in check">
          {session.state === "loading" ? (
            <Skeleton className="h-4 w-24" />
          ) : email ? (
            <span className="inline-flex items-center gap-1.5 text-primary">
              <CircleCheck className="size-4" />
              Passed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <CircleX className="size-4" />
              Not passed
            </span>
          )}
        </Row>
      </CardContent>
    </Card>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-0 last:pb-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate">{children}</span>
    </div>
  )
}
