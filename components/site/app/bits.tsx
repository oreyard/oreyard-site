"use client"

import { file } from "@/components/site/world"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

/*
 * The copy of the app is built from shadcn's components. Inside the window, shadcn's colour
 * variables point at the app's theme (see theme.ts), so they look like Oreyard's own.
 */

/** A friend's face, in pixels, as a rounded square like the app's avatars. */
export function Face({ name, size = 28, className }: { name: string; size?: number; className?: string }) {
  return (
    <img
      src={`/art/face-${file(name)}.png`}
      alt=""
      width={size}
      height={size}
      className={cn("pixelated shrink-0 rounded-[6px]", className)}
      style={{ width: size, height: size }}
    />
  )
}

/** shadcn's Button, at the app's size. */
export function Btn({
  kind = "plain",
  className,
  ...props
}: React.ComponentProps<typeof Button> & { kind?: "plain" | "primary" | "quiet" | "danger" }) {
  const variant = kind === "primary" ? "default" : kind === "quiet" ? "ghost" : kind === "danger" ? "destructive" : "outline"
  return <Button type="button" variant={variant} size="sm" className={cn("h-8 rounded-[8px] px-3 text-[13px]", className)} {...props} />
}

/** shadcn's Toggle Group, as the app's row of choices where one is picked. */
export function Seg<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T
  options: [T, string][]
  onChange: (value: T) => void
  label: string
  className?: string
}) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => next && onChange(next as T)}
      aria-label={label}
      spacing={0}
      className={cn("w-full rounded-[9px] bg-card p-[3px] ring-1 ring-border", className)}
    >
      {options.map(([id, text]) => (
        <ToggleGroupItem
          key={id}
          value={id}
          size="sm"
          className="h-7 flex-1 rounded-[7px]! px-2.5 text-[12.5px] font-normal text-muted-foreground data-[state=on]:bg-popover data-[state=on]:font-medium data-[state=on]:text-foreground data-[state=on]:shadow-sm"
        >
          {text}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

/** shadcn's Switch. */
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return <Switch checked={on} onCheckedChange={onChange} aria-label={label} />
}

/** A card on the app's background. */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn("rounded-[12px] bg-card ring-1 ring-border", className)} />
}

/** shadcn's Input, at the app's size. */
export function Field({ className, ...props }: React.ComponentProps<typeof Input>) {
  return <Input {...props} className={cn("h-8 rounded-[8px] bg-background text-[13px] dark:bg-background", className)} />
}
