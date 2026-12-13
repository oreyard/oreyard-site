"use client"

import { ArrowDownToLine } from "lucide-react"

import Magnet from "@/components/Magnet"
import { Button } from "@/components/ui/button"
import { LinuxIcon, WindowsIcon } from "@/components/site/brand"
import { useOs } from "@/lib/browser"
import { cn } from "@/lib/utils"

type Links = { windows?: string; linux?: string }

/** The big green button: the right file for the visitor's system, or the download section. */
export function DownloadButton({ links, className, track }: { links: Links; className?: string; track?: string }) {
  const os = useOs()
  const href = os === "windows" ? links.windows : os === "linux" ? links.linux : undefined
  const label = os === "windows" ? "Download for Windows" : os === "linux" ? "Download for Linux" : "Download"
  const Icon = os === "windows" ? WindowsIcon : os === "linux" ? LinuxIcon : ArrowDownToLine
  return (
    <Magnet padding={40} magnetStrength={6} maxOffset={10} wrapperClassName="inline-block">
      <Button
        asChild
        size="lg"
        className={cn(
          "h-12 gap-2.5 rounded-full px-6 text-[15px] font-medium glow-green hover:bg-primary hover:brightness-110",
          className,
        )}
      >
        <a href={href ?? "/download"} data-track={track}>
          <Icon className="size-[18px]" />
          {label}
        </a>
      </Button>
    </Magnet>
  )
}
