"use client"

import { ArrowDownToLine } from "lucide-react"

import PillNav from "@/components/PillNav"
import StarBorder from "@/components/StarBorder"
import { nav } from "@/lib/site"

/** A glass pill of links over the land, and a download button with a star running round it. */
export function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex items-start justify-between gap-3 px-3 pt-3 sm:px-5 sm:pt-4">
      <PillNav
        logo={<img src="/logo.svg" alt="" width={28} height={28} />}
        logoAlt="Oreyard, back to the top"
        logoHref="#top"
        items={nav.map((item) => ({ label: item.label, href: item.href }))}
        defaultActiveIndex={-1}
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
      />
      <StarBorder
        as="a"
        href="#download"
        color="#8be35c"
        trailColor="#5fc655"
        duration={5}
        radius={999}
        hover="brighten"
        backgroundColor="rgb(10 14 12 / 0.72)"
        className="shrink-0 backdrop-blur-xl"
      >
        <span className="flex h-9 items-center gap-2 px-3.5 text-[14px] font-medium">
          <ArrowDownToLine className="size-4" />
          Download
        </span>
      </StarBorder>
    </header>
  )
}
