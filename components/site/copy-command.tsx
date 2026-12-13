"use client"

import { Check, Copy } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { track } from "@/lib/analytics"

/**
 * A line to paste into a terminal, with a button that copies it. `what` names it for the visit counter;
 * the copied text itself is never counted (on the invite page it is a friend's address).
 */
export function CopyCommand({ command, what }: { command: string; what: "linux-run" | "invite-address" }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    await navigator.clipboard.writeText(command)
    setCopied(true)
    track("copy", { what })
    toast.success("Copied")
    setTimeout(() => setCopied(false), 1600)
  }
  return (
    <div className="flex min-w-0 items-center gap-1 rounded-lg border bg-background/60 py-1 pr-1 pl-3">
      <code className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-foreground/85">{command}</code>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" onClick={copy} aria-label="Copy">
            {copied ? <Check className="text-primary" /> : <Copy />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>Copy</TooltipContent>
      </Tooltip>
    </div>
  )
}
