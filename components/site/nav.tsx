"use client"

import { Menu } from "lucide-react"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { GitHubIcon, Logo } from "@/components/site/brand"
import { nav, site } from "@/lib/site"
import { cn } from "@/lib/utils"

/** The bar at the top: see-through over the hero, glass once the page moves. */
export function Nav() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24)
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3">
      <div
        className={cn(
          "flex h-14 w-full max-w-6xl items-center justify-between rounded-2xl border px-3 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 sm:pl-4",
          scrolled
            ? "border-border bg-background/70 shadow-[0_8px_32px_-12px_rgb(0_0_0/0.6)] backdrop-blur-xl"
            : "border-transparent bg-transparent",
        )}
      >
        <a href="#top" aria-label="Oreyard, back to the top" className="rounded-md">
          <Logo />
        </a>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <Button asChild variant="ghost" size="sm" className="hidden h-9 gap-2 rounded-lg px-3 text-muted-foreground hover:text-foreground sm:inline-flex">
            <a href={site.github} target="_blank" rel="noreferrer">
              <GitHubIcon />
              GitHub
            </a>
          </Button>
          <Button asChild size="sm" className="h-9 rounded-lg px-3.5 font-medium">
            <a href="#download">Download</a>
          </Button>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="size-9 md:hidden" aria-label="Open the menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="top" className="border-border bg-background/95 backdrop-blur-xl">
              <SheetHeader>
                <SheetTitle>
                  <Logo />
                </SheetTitle>
              </SheetHeader>
              <nav aria-label="Main" className="flex flex-col px-4 pb-6">
                {[...nav, { label: "GitHub", href: site.github }].map((item) => (
                  <SheetClose asChild key={item.href}>
                    <a href={item.href} className="border-b py-4 text-lg tracking-[-0.01em] last:border-0">
                      {item.label}
                    </a>
                  </SheetClose>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
