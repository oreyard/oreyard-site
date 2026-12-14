"use client"

import { ListFilter, Plus, X } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"

import { useWebsite } from "@/components/admin/website/data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  FIELD_GROUPS,
  FIELD_NAME,
  OP_NAME,
  readFilters,
  said,
  shown,
  writeFilters,
  type Field,
  type Filter,
  type Match,
  type Op,
  type Table,
} from "@/lib/admin/website"

const same = (a: Filter, b: Filter) => a.field === b.field && a.op === b.op && a.value === b.value

/** The filters in the page's address, and ways to change them. */
export function useFilters() {
  const params = useSearchParams()
  const router = useRouter()
  const path = usePathname()
  const { filters, match } = readFilters(new URLSearchParams(params.toString()))
  const set = (next: Filter[], nextMatch: Match = match) => {
    const search = writeFilters(new URLSearchParams(params.toString()), next, nextMatch).toString()
    router.replace(search ? `${path}?${search}` : path, { scroll: false })
  }
  return {
    filters,
    match,
    add: (filter: Filter) => set([...filters.filter((f) => !same(f, filter)), filter]),
    remove: (filter: Filter) => set(filters.filter((f) => !same(f, filter))),
    setMatch: (next: Match) => set(filters, next),
    clear: () => set([]),
  }
}

/** The header's Filter button: pick what, how, and a value (from the range's own values). */
export function FilterButton() {
  const { add } = useFilters()
  const [open, setOpen] = useState(false)
  const [field, setField] = useState<Field>("path")
  const [op, setOp] = useState<Op>("is")
  const [value, setValue] = useState("")
  const typed = op === "has" || op === "hasnt"

  const done = (filter: Filter) => {
    add(filter)
    setOpen(false)
    setValue("")
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" className="gap-2 font-normal">
          <ListFilter className="text-muted-foreground" />
          Filter
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-80 flex-col gap-3 p-3">
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Select value={field} onValueChange={(next) => (setField(next as Field), setValue(""))}>
            <SelectTrigger className="w-full" aria-label="What">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FIELD_GROUPS.map((group) => (
                <SelectGroup key={group.group}>
                  <SelectLabel>{group.group}</SelectLabel>
                  {group.fields.map(([key, name]) => (
                    <SelectItem key={key} value={key}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
          <Select value={op} onValueChange={(next) => setOp(next as Op)}>
            <SelectTrigger aria-label="How">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {(Object.keys(OP_NAME) as Op[]).map((key) => (
                <SelectItem key={key} value={key}>
                  {OP_NAME[key]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (value.trim()) done({ field, op, value: value.trim() })
          }}
        >
          <Input autoFocus value={value} onChange={(event) => setValue(event.target.value)} placeholder={typed ? "Words" : "Search"} aria-label="Value" />
          {typed && (
            <Button type="submit" size="icon" disabled={!value.trim()} aria-label="Add the filter">
              <Plus />
            </Button>
          )}
        </form>
        {!typed && open && <Suggestions field={field} search={value} pick={(picked) => done({ field, op, value: picked })} />}
      </PopoverContent>
    </Popover>
  )
}

/** The field's values in this range, most visitors first; the typed words narrow them. */
function Suggestions({ field, search, pick }: { field: Field; search: string; pick: (value: string) => void }) {
  const { data } = useWebsite<Table>("table", { field, limit: "100" }, { filtered: false })
  if (!data) return <p className="px-1 text-[13px] text-muted-foreground">Loading…</p>
  const words = search.trim().toLowerCase()
  const rows = data.rows.filter((row) => !words || said(field, row.value).toLowerCase().includes(words) || String(row.value ?? "").toLowerCase().includes(words))
  if (!rows.length) return <p className="px-1 text-[13px] text-muted-foreground">None in this range</p>
  return (
    <ul className="-mx-1 flex max-h-64 flex-col overflow-auto">
      {rows.map((row) => {
        const s = shown(field, row.value)
        return (
          <li key={String(row.value)}>
            <button
              type="button"
              onClick={() => pick(row.value ?? "")}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
            >
              {s.flag && <span aria-hidden>{s.flag}</span>}
              <span className={s.none ? "text-muted-foreground" : "min-w-0 truncate"}>{s.text}</span>
              {s.after && <span className="truncate text-muted-foreground">{s.after}</span>}
              <span className="ml-auto pl-2 text-muted-foreground tabular-nums">{row.visitors}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** The filters in use, under the header: each with ×, then all-or-any and Clear. */
export function FilterChips() {
  const { filters, match, remove, setMatch, clear } = useFilters()
  if (!filters.length) return null
  return (
    <div className="flex basis-full flex-wrap items-center gap-2 pb-1">
      {filters.map((f) => (
        <span
          key={`${f.field}:${f.op}:${f.value}`}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border bg-card pr-1 pl-2.5 text-[13px]"
        >
          <span className="text-muted-foreground">{FIELD_NAME[f.field]}</span>
          <span className="text-muted-foreground">{OP_NAME[f.op]}</span>
          <span className="max-w-60 truncate font-medium">{f.op === "has" || f.op === "hasnt" ? `“${f.value}”` : said(f.field, f.value || null)}</span>
          <button
            type="button"
            onClick={() => remove(f)}
            className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label={`Remove ${FIELD_NAME[f.field]} ${OP_NAME[f.op]} ${f.value}`}
          >
            <X className="size-3.5" />
          </button>
        </span>
      ))}
      {filters.length > 1 && (
        <ToggleGroup type="single" variant="outline" size="sm" value={match} onValueChange={(next) => next && setMatch(next as Match)} aria-label="Which must match">
          <ToggleGroupItem value="all">All of them</ToggleGroupItem>
          <ToggleGroupItem value="any">Any of them</ToggleGroupItem>
        </ToggleGroup>
      )}
      <Button variant="ghost" size="sm" onClick={clear} className="text-muted-foreground">
        Clear
      </Button>
    </div>
  )
}
