"use client"

import { ArrowDownToLine } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"

import PillNav from "@/components/PillNav"
import StarBorder from "@/components/StarBorder"
import { nav } from "@/lib/site"
import { cn } from "@/lib/utils"

/** Hidden while you scroll down through the page, back the moment you scroll up. */
function useTucked() {
  const [tucked, setTucked] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - last) < 6) return
      setTucked(y > last && y > 160)
      last = y
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])
  return tucked
}

/** A glass pill of the site's pages, and a download button with a star running round it. */
export function Nav() {
  const path = usePathname()
  const tucked = useTucked()
  const here = nav.find((item) => path === item.href || path.startsWith(`${item.href}/`))
  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 flex items-start justify-between gap-3 px-3 pt-3 transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] sm:px-5 sm:pt-4",
        tucked && "-translate-y-[130%]",
      )}
    >
      <PillNav
        logo={<img src="/logo.svg" alt="" width={28} height={28} />}
        logoAlt="Oreyard home"
        logoHref="/"
        items={nav.map((item) => ({ label: item.label, href: item.href }))}
        activeHref={here?.href ?? ""}
        linkComponent={Link}
        theme="dark"
        layout="joined"
        surface="glass"
        size="md"
        itemStyle="plain"
        hoverEffect="glide"
        indicator="dot"
        highlightColor="#5fc655"
        highlightTextColor="#06150a"
        collapse="auto"
        // On a phone the pill only wraps the logo and the menu button; the menu opens wider than it.
        // The open menu covers the page's big heading: make it nearly solid so its links read.
        className="data-[collapsed]:w-auto! data-[collapsed]:gap-2! [--pn-panel-w:min(16rem,calc(100vw-24px))] data-[panel]:[--pn-surface:rgb(20_21_26/0.96)]!"
      />
      <StarBorder
        as={Link}
        href="/download"
        color="#8be35c"
        trailColor="#5fc655"
        duration={5}
        radius={999}
        hover="brighten"
        backgroundColor="rgb(10 14 12 / 0.72)"
        // No padding of its own: the button is exactly as tall as the pill beside it.
        className="shrink-0 p-0! backdrop-blur-xl"
      >
        <span className="flex h-11 items-center gap-2 px-4 text-[14px] font-medium">
          <ArrowDownToLine className="size-4" />
          Download
        </span>
      </StarBorder>
    </header>
  )
}
