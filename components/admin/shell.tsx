"use client"

import { ChevronsUpDown, ExternalLink, LogOut, RotateCw, ShieldAlert, ShieldX, Unplug } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Suspense } from "react"

import { SessionProvider, useSession, type Session } from "@/components/admin/session"
import { RangePicker } from "@/components/admin/range-picker"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { NAV, SETTINGS, SIGN_OUT, pageAt, type Page } from "@/lib/admin/nav"

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <SidebarProvider>
        <AdminSidebar />
        <SidebarInset className="min-w-0">
          <Header />
          <main className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-10 sm:px-6">
            <Gate>{children}</Gate>
          </main>
        </SidebarInset>
      </SidebarProvider>
    </SessionProvider>
  )
}

function NavLink({ page, active }: { page: Page; active: boolean }) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} tooltip={page.title}>
        <Link href={page.href}>
          <page.icon />
          <span>{page.title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function AdminSidebar() {
  const current = pageAt(usePathname())
  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="Oreyard Admin">
              <Link href="/admin">
                <img src="/logo.svg" alt="" width={32} height={32} className="size-8 shrink-0" />
                <span className="flex flex-col gap-0.5 leading-none">
                  <span className="font-semibold tracking-[-0.01em]">Oreyard</span>
                  <span className="font-pixel text-[11px] text-sidebar-primary">Admin</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {NAV.map((section, i) => (
          <SidebarGroup key={section.group ?? i}>
            {section.group && <SidebarGroupLabel>{section.group}</SidebarGroupLabel>}
            <SidebarGroupContent>
              <SidebarMenu>
                {section.pages.map((page) => (
                  <NavLink key={page.href} page={page} active={page === current} />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <NavLink page={SETTINGS} active={SETTINGS === current} />
          <Person />
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

/** The two letters before the @, as a face for the signed-in person. */
const initials = (email: string) => email.split("@")[0].replace(/[^a-z0-9]/gi, "").slice(0, 2).toUpperCase() || "?"

function Person() {
  const { session } = useSession()
  if (session.state === "loading") {
    return (
      <SidebarMenuItem>
        <div className="flex h-12 items-center gap-2 px-2">
          <Skeleton className="size-8 rounded-lg" />
          <Skeleton className="h-3 flex-1" />
        </div>
      </SidebarMenuItem>
    )
  }
  const email = session.state === "in" ? session.email : null
  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton size="lg" tooltip={email ?? "Not signed in"}>
            <Avatar className="size-8 rounded-lg">
              <AvatarFallback className="rounded-lg bg-sidebar-accent text-[12px] font-medium">
                {email ? initials(email) : "–"}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 flex-1 truncate text-[13px]">{email ?? "Not signed in"}</span>
            <ChevronsUpDown className="ml-auto size-4 text-muted-foreground" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-56">
          {email && <DropdownMenuLabel className="truncate font-normal text-muted-foreground">{email}</DropdownMenuLabel>}
          <DropdownMenuItem asChild>
            <a href="/" target="_blank" rel="noreferrer">
              <ExternalLink />
              Open the website
            </a>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <a href={SIGN_OUT}>
              <LogOut />
              Sign out
            </a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}

function Header() {
  const page = pageAt(usePathname())
  return (
    <header className="sticky top-0 z-10 flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 bg-background/80 px-4 py-2 backdrop-blur-md sm:px-6">
      <SidebarTrigger className="-ml-1.5" />
      <h1 className="text-[17px] font-semibold tracking-[-0.02em]">{page.title}</h1>
      {page.range && (
        <div className="ml-auto">
          {/* The range lives in the page's address, which a static page only knows in the browser. */}
          <Suspense fallback={<Skeleton className="h-8 w-56" />}>
            <RangePicker days={page.range === "days"} />
          </Suspense>
        </div>
      )}
    </header>
  )
}

const STOPPED: Record<Exclude<Extract<Session, { state: "out" }>["reason"], "offline">, { icon: typeof ShieldX; title: string; text: string; action: "sign-in" | "sign-out" | "retry" | null }> = {
  "signed-out": { icon: ShieldAlert, title: "Your sign-in has ended", text: "Sign in again to keep going.", action: "sign-in" },
  "not-allowed": { icon: ShieldX, title: "This account can't open the panel", text: "Sign out, then sign in with an allowed email.", action: "sign-out" },
  "not-set-up": { icon: ShieldX, title: "The panel isn't set up yet", text: "The Access settings or ADMIN_EMAILS are missing on Cloudflare.", action: null },
  error: { icon: Unplug, title: "Couldn't check your sign-in", text: "Cloudflare Access didn't answer.", action: "retry" },
}

/** The page itself, or why it can't be shown. With no Worker at all (`npm run dev`), pages show empty. */
function Gate({ children }: { children: React.ReactNode }) {
  const { session, retry } = useSession()
  if (session.state === "out" && session.reason !== "offline") {
    const stop = STOPPED[session.reason]
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <div className="flex max-w-sm flex-col items-center gap-3 text-center">
          <span className="flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <stop.icon className="size-5" />
          </span>
          <h2 className="text-[17px] font-semibold tracking-[-0.02em]">{stop.title}</h2>
          <p className="text-[14px] text-muted-foreground">{stop.text}</p>
          {stop.action === "sign-in" && <Button onClick={() => window.location.reload()}>Sign in again</Button>}
          {stop.action === "sign-out" && (
            <Button asChild variant="outline">
              <a href={SIGN_OUT}>Sign out</a>
            </Button>
          )}
          {stop.action === "retry" && (
            <Button variant="outline" onClick={retry}>
              <RotateCw />
              Try again
            </Button>
          )}
        </div>
      </div>
    )
  }
  return (
    <>
      {session.state === "out" && (
        <p className="flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-[13px] text-muted-foreground">
          <Unplug className="size-4" />
          No connection to the panel&apos;s data here.
        </p>
      )}
      {children}
    </>
  )
}
