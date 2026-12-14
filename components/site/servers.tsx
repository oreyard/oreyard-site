"use client"

import { Anvil, Pickaxe, Send, Spool, TabletSmartphone, type LucideIcon } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"

import Magnet from "@/components/Magnet"
import { cn } from "@/lib/utils"

type Kind = { name: string; icon: LucideIcon; what: string; soon?: boolean }

/** The kinds of Minecraft server. Keep it true: only the ones without `soon` can be made today. */
const KINDS: Kind[] = [
  { name: "Vanilla", icon: Pickaxe, what: "Minecraft as Mojang makes it" },
  { name: "Paper", icon: Send, what: "Faster, and runs plugins" },
  { name: "Fabric", icon: Spool, what: "Mods", soon: true },
  { name: "Forge", icon: Anvil, what: "Mods", soon: true },
  { name: "Bedrock", icon: TabletSmartphone, what: "Friends on phones and consoles", soon: true },
]

/** The servers Oreyard makes, in a row under the app, like the apps a music player plays from. */
export function Servers() {
  const still = useReducedMotion()
  return (
    <section
      aria-labelledby="servers"
      // On a tall screen the app's window stops growing at 780 px, leaving empty room under its
      // things to try (see hero.tsx: 120 above, 22 + the row below): the row moves up into it.
      className="mx-auto max-w-4xl px-5 pt-14 pb-2 sm:px-8 sm:pt-16 md:max-xl:-mt-[max(0px,calc(100svh-992px))] xl:-mt-[max(0px,calc(100svh-954px))]"
    >
      <h2 id="servers" className="sr-only">
        The Minecraft servers Oreyard makes
      </h2>
      <ul className="flex flex-wrap justify-center gap-x-6 gap-y-8 sm:gap-x-12">
        {KINDS.map((kind, index) => (
          <motion.li
            key={kind.name}
            initial={still ? false : { opacity: 0, y: 14, filter: "blur(6px)" }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="w-[88px]"
          >
            <Magnet padding={40} magnetStrength={4} maxOffset={8} disabled={!!still} wrapperClassName="w-full" innerClassName="w-full">
              <div title={kind.soon ? `${kind.name}: coming soon` : `${kind.name}: ${kind.what}`} className="group flex flex-col items-center gap-3 text-center">
                <span
                  className={cn(
                    "flex size-14 items-center justify-center rounded-2xl ring-1 transition-colors",
                    kind.soon
                      ? "bg-white/[0.02] text-foreground/35 ring-white/[0.06]"
                      : "bg-white/[0.05] text-foreground ring-white/10 group-hover:bg-primary/10 group-hover:text-primary group-hover:ring-primary/30",
                  )}
                >
                  <kind.icon className="size-7" strokeWidth={1.6} aria-hidden />
                </span>
                <span className={cn("text-[13px] leading-tight", kind.soon ? "text-foreground/40" : "text-foreground/75")}>
                  {kind.name}
                  {kind.soon && (
                    <span className="mt-1.5 block font-pixel text-[9px] tracking-[0.14em] text-primary/70 uppercase">Soon</span>
                  )}
                </span>
              </div>
            </Magnet>
          </motion.li>
        ))}
      </ul>
    </section>
  )
}
