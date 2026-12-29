"use client"

import { ArrowDownToLine } from "lucide-react"

import Magnet from "@/components/Magnet"
import { Button } from "@/components/ui/button"
import { AppleIcon, LinuxIcon, WindowsIcon } from "@/components/site/brand"
import { useOs } from "@/lib/browser"
import { cn } from "@/lib/utils"

/** The newest release's file for each system. A release can come out without the Mac's, if its build failed. */
export type Links = { windows?: string; linux?: string; mac?: string }

const FOR = {
  windows: { label: "Download for Windows", Icon: WindowsIcon },
  linux: { label: "Download for Linux", Icon: LinuxIcon },
  mac: { label: "Download for Mac", Icon: AppleIcon },
}

/** The big green button: the right file for the visitor's system, or the download section. */
export function DownloadButton({ links, className, track }: { links: Links; className?: string; track?: string }) {
  const os = useOs()
  const href = os === "other" ? undefined : links[os]
  // No file for this system in the newest release: plain "Download", to the page that says why.
  const { label, Icon } = os !== "other" && href ? FOR[os] : { label: "Download", Icon: ArrowDownToLine }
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
