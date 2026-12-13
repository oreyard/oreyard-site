import { cn } from "@/lib/utils"

/**
 * The pixel land from the app, with little people standing on it, placed exactly where the app
 * would put them. The land is drawn by Oreyard's own code at 4 screen pixels per dot.
 */

/** Size of the wide land picture, and where its ground and fire are, in picture pixels. */
export const LAND = { width: 2880, height: 1080, ground: 872, fire: 1488 }
const DOT = 4

export type Person = {
  name: string
  /** Picture pixels from the fire, left is negative. */
  x: number
  /** Something they are saying. */
  says?: string
}

export function file(name: string) {
  return name.toLowerCase().replace(".", "-")
}

/** Percent of the land's width or height. */
function across(px: number) {
  return `${(px / LAND.width) * 100}%`
}
function down(px: number) {
  return `${(px / LAND.height) * 100}%`
}

/**
 * The land at its own shape, covering whatever holds it (like `object-fit: cover`, anchored to the
 * bottom), so people placed in it stay on the ground at every screen size.
 */
export function World({
  time,
  people = [],
  className,
  children,
}: {
  time: "day" | "night"
  people?: Person[]
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      style={{ containerType: "size" }}
      aria-hidden
    >
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2"
        style={{
          width: `max(100cqw, calc(100cqh * ${LAND.width / LAND.height}))`,
          aspectRatio: `${LAND.width} / ${LAND.height}`,
        }}
      >
        <img
          src={`/art/land-wide-${time}.webp`}
          alt=""
          width={LAND.width}
          height={LAND.height}
          className="pixelated absolute inset-0 size-full"
          fetchPriority="high"
        />
        {children}
        {people.map((person, index) => {
          const left = LAND.fire + person.x - (16 * DOT) / 2
          return (
            <div
              key={person.name}
              className="absolute flex flex-col items-center"
              style={{
                left: across(left),
                width: across(16 * DOT),
                bottom: down(LAND.height - LAND.ground),
              }}
            >
              {/* What they say sits above their name, both just over their head. */}
              <span className="absolute bottom-[calc(100%+4px)] flex flex-col items-center gap-[5px] max-sm:hidden">
                {person.says && (
                  <span className="max-w-[16em] rounded-lg bg-[#0c100e]/90 px-2.5 py-1.5 text-[clamp(9px,0.75vw,13px)] whitespace-nowrap text-foreground/90 shadow-lg ring-1 ring-white/10 motion-safe:animate-[bubble-in_0.5s_1.4s_both_cubic-bezier(.2,.9,.3,1.3)]">
                    {person.says}
                  </span>
                )}
                <span className="rounded-[5px] bg-[#0c100e]/85 px-1.5 py-0.5 font-pixel text-[clamp(8px,0.62vw,11px)] whitespace-nowrap text-foreground/90 ring-1 ring-white/10">
                  {person.name}
                </span>
              </span>
              <img
                src={`/art/person-${file(person.name)}.png`}
                alt=""
                width={16}
                height={32}
                className="pixelated idle w-full"
                style={{ animationDelay: `${index * -0.45}s`, ["--dot" as string]: "-2px" }}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
