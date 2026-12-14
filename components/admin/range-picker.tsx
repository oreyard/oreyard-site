"use client"

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import type { DateRange } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { LABEL, MENU, MENU_DAYS, canStep, dayText, describe, inWholeDays, rangeSearch, readRange, spanOf, type Range } from "@/lib/admin/range"

/** The address's words that are the range's. */
export const RANGE_KEYS = ["range", "from", "to", "step"]

/** The range in the page's address, and a way to change it. */
export function useRange() {
  const params = useSearchParams()
  const router = useRouter()
  const path = usePathname()
  const range = readRange(new URLSearchParams(params.toString()))
  const go = (next: Range) => {
    const search = new URLSearchParams(rangeSearch(next))
    // Everything else in the address (the website's filters) stays.
    for (const [key, value] of params) if (!RANGE_KEYS.includes(key)) search.append(key, value)
    const text = search.toString()
    router.replace(text ? `${path}?${text}` : path, { scroll: false })
  }
  return { range, go }
}

/** "Now", refreshed every minute, so "Last 24 hours" moves on while the panel stays open. */
export function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return now
}

/** `days`: the page's numbers come in whole days (see `Page.range`). */
export function RangePicker({ days = false }: { days?: boolean }) {
  const { range: asked, go } = useRange()
  const range = days ? inWholeDays(asked) : asked
  const now = useNow()
  const [custom, setCustom] = useState(false)
  const [draft, setDraft] = useState<DateRange | undefined>()
  const stepping = canStep(range)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  const openCustom = () => {
    const span = spanOf(range, now)
    const end = new Date(span.end.getFullYear(), span.end.getMonth(), span.end.getDate() - 1)
    setDraft(span.start ? { from: span.start, to: end > today ? today : end } : undefined)
    // After the menu has closed and given focus back, or the calendar would close at once.
    requestAnimationFrame(() => setCustom(true))
  }

  const apply = () => {
    if (!draft?.from) return
    go({ from: dayText(draft.from), to: dayText(draft.to ?? draft.from), step: 0 })
    setCustom(false)
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Earlier"
        disabled={!stepping}
        onClick={() => go({ ...range, step: range.step - 1 })}
      >
        <ChevronLeft />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Later"
        disabled={!stepping || range.step >= 0}
        onClick={() => go({ ...range, step: range.step + 1 })}
      >
        <ChevronRight />
      </Button>
      <Popover open={custom} onOpenChange={setCustom}>
        <PopoverAnchor asChild>
          <div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="min-w-40 justify-between gap-3 font-normal tabular-nums">
                  {describe(range, now)}
                  <ChevronDown className="text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48" onCloseAutoFocus={(event) => custom && event.preventDefault()}>
                <DropdownMenuRadioGroup
                  value={"from" in range ? "custom" : range.preset}
                  onValueChange={(value) => (value === "custom" ? openCustom() : go({ preset: value as keyof typeof LABEL, step: 0 }))}
                >
                  {(days ? MENU_DAYS : MENU).map((item, i) =>
                    item === "-" ? (
                      <DropdownMenuSeparator key={`line-${i}`} />
                    ) : (
                      <DropdownMenuRadioItem key={item} value={item}>
                        {LABEL[item]}
                      </DropdownMenuRadioItem>
                    ),
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioItem value="custom" onSelect={() => "from" in range && openCustom()}>
                    Custom range…
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </PopoverAnchor>
        <PopoverContent align="end" className="w-auto p-0">
          <Calendar
            mode="range"
            numberOfMonths={2}
            weekStartsOn={1}
            selected={draft}
            onSelect={setDraft}
            // The range's last month on the right, the one before it on the left.
            defaultMonth={new Date((draft?.to ?? draft?.from ?? today).getFullYear(), (draft?.to ?? draft?.from ?? today).getMonth() - 1)}
            endMonth={today}
            disabled={{ after: today }}
          />
          <div className="flex items-center justify-between gap-3 border-t px-3 py-2.5">
            <span className="text-[13px] text-muted-foreground tabular-nums">
              {draft?.from ? describe({ from: dayText(draft.from), to: dayText(draft.to ?? draft.from), step: 0 }, now) : "Pick the first day"}
            </span>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setCustom(false)}>
                Cancel
              </Button>
              <Button size="sm" disabled={!draft?.from} onClick={apply}>
                Apply
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}

