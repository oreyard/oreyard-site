import { InView } from "@/components/site/in-view"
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
  /** A name tag over their head, like the app shows. */
  label?: string
}

/** The sixteen made-up people who have pictures; anyone else borrows one of their skins. */
const DRAWN = [
  "riyaplays_07", "kabirbuilds", "meeramoon_", "amanthegreat7", "zara_x", "neelcrafts", "ishaan-mp4", "taratorch",
  "dev_on_dirt", "aarav", "pixelpia", "kiko", "samtheminer", "noor", "oakandash", "vihaan_yt",
]

export function file(name: string) {
  const key = name.toLowerCase().replace(".", "-")
  if (DRAWN.includes(key)) return key
  let hash = 0
  for (const c of key) hash = (hash * 31 + c.charCodeAt(0)) >>> 0
  return DRAWN[hash % DRAWN.length]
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
 * bottom), so people placed in it stay on the ground at every screen size. `over` is drawn above
 * people's heads, by name: what they're saying, or the box to say something.
 */
export function World({
  time,
  src,
  people = [],
  over,
  className,
  children,
}: {
  time: "day" | "night"
  /** Another land picture, like a theme's; the site's own by default. */
  src?: string
  people?: Person[]
  over?: Record<string, React.ReactNode>
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      style={{ containerType: "size" }}
      aria-hidden={!over || Object.keys(over).length === 0}
    >
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2"
        style={{
          width: `max(100cqw, calc(100cqh * ${LAND.width / LAND.height}))`,
          aspectRatio: `${LAND.width} / ${LAND.height}`,
        }}
      >
        <img
          key={src ?? time}
          src={src ?? `/art/land-wide-${time}.webp`}
          alt=""
          width={LAND.width}
          height={LAND.height}
          className="pixelated absolute inset-0 size-full motion-safe:animate-[land-in_0.7s_ease-out]"
          fetchPriority="high"
        />
        {children}
        {people.map((person, index) => {
          const left = LAND.fire + person.x - (16 * DOT) / 2
          const above = over?.[person.name] ?? null
          return (
            // Left out when the land's cropped sides would cut them (and their name tag) in half.
            <InView key={person.name} x={LAND.fire - LAND.width / 2 + person.x} half={(16 * DOT) / 2 + 40} landWidth={LAND.width}>
            <div
              className="absolute flex flex-col items-center motion-safe:animate-[arrive_0.6s_cubic-bezier(.2,.9,.3,1.2)_both]"
              style={{
                left: across(left),
                width: across(16 * DOT),
                bottom: down(LAND.height - LAND.ground),
              }}
            >
              {(person.label || above) && (
                <span className="absolute bottom-[calc(100%+5px)] flex flex-col items-center gap-[6px]">
                  {above}
                  {person.label && (
                    <span className="rounded-[6px] bg-[var(--ap-tag,rgb(8_14_14/0.86))] px-1.5 py-0.5 text-[clamp(9px,0.8cqw,12px)] font-medium whitespace-nowrap text-[var(--ap-fg,#f2f5f2)]">
                      {person.label}
                    </span>
                  )}
                </span>
              )}
              <img
                src={`/art/person-${file(person.name)}.png`}
                alt=""
                width={16}
                height={32}
                className="pixelated idle w-full"
                style={{ animationDelay: `${index * -0.45}s`, ["--dot" as string]: "-2px" }}
              />
            </div>
            </InView>
          )
        })}
      </div>
    </div>
  )
}
