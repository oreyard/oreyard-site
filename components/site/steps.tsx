"use client"

import ScrollStack, { ScrollStackItem } from "@/components/ScrollStack"
import Shuffle from "@/components/Shuffle"

const STEPS = [
  {
    title: "Make a world",
    text: "Pick a name, a version, and Paper, Vanilla or Fabric. Oreyard fetches the right Java and the server itself. Already have a world from single player? Bring it along.",
    shot: "setup",
    alt: "Making a world: its name, who owns Minecraft, the server type, memory and version.",
  },
  {
    title: "Let your friends in",
    text: "Add them by their Minecraft name and share one address. Friends on your Wi-Fi get in at once; From anywhere opens the world to friends in other homes.",
    shot: "friends",
    alt: "Friends: who is here, who came today, and adding someone by name.",
  },
  {
    title: "Play together",
    text: "See who's here and what they say, and answer from the app. Oreyard taps you on the shoulder when a friend joins, even while you're in the game.",
    shot: "chat",
    alt: "Chat: messages from friends in the world, with a box to reply.",
  },
  {
    title: "Never lose a build",
    text: "A backup every time you stop playing, kept for a week, two or a month. Something broke? Bring yesterday's world back in one click.",
    shot: "backups",
    alt: "Backups: your world is safe, backups listed by day, each with a Restore button.",
  },
]

/** Four cards that pile up as you scroll: each step lands on the one before. */
export function Steps() {
  return (
    <section id="how" aria-labelledby="how-title" className="relative scroll-mt-20 pt-24 sm:pt-32">
      <div className="mx-auto mb-14 flex max-w-6xl flex-col gap-5 px-5 sm:mb-20 sm:px-8 md:flex-row md:items-end md:justify-between">
        <h2 id="how-title" className="max-w-2xl text-[clamp(2.4rem,5.4vw,4.5rem)] leading-[1] font-semibold tracking-[-0.045em] text-balance">
          From nothing to playing, in four steps.
        </h2>
        <p className="max-w-xs text-[16px] leading-relaxed text-muted-foreground">
          No config files, no commands, no port forwarding guides.
        </p>
      </div>

      <ScrollStack
        useWindowScroll
        itemDistance={120}
        itemStackDistance={26}
        stackPosition="14%"
        itemScale={0.04}
        baseScale={0.86}
        dimAmount={0.35}
        className="mx-auto max-w-6xl"
      >
        {STEPS.map((step, index) => (
          <ScrollStackItem
            key={step.title}
            itemClassName="h-auto overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#0d1110] p-0 text-foreground [background:#0d1110]"
          >
            <div className="grid items-stretch gap-0 md:grid-cols-[0.9fr_1.4fr]">
              <div className="flex flex-col justify-between gap-10 p-7 sm:p-10">
                <Shuffle
                  text={`0${index + 1}/04`}
                  tag="span"
                  className="font-pixel text-[13px] tracking-[0.1em] text-primary"
                  shuffleTimes={3}
                  scrambleCharset="0123456789"
                  triggerOnce
                />
                <div>
                  <h3 className="text-[clamp(1.9rem,3.2vw,2.8rem)] leading-[1.02] font-semibold tracking-[-0.035em]">{step.title}</h3>
                  <p className="mt-4 max-w-sm text-[16px] leading-relaxed text-muted-foreground">{step.text}</p>
                </div>
              </div>
              <div className="relative border-t border-white/[0.06] bg-[#0a0d0c] p-3 sm:p-4 md:border-t-0 md:border-l">
                <img
                  src={`/shots/${step.shot}.webp`}
                  srcSet={`/shots/${step.shot}-1300.webp 1300w, /shots/${step.shot}.webp 2600w`}
                  sizes="(min-width: 1024px) 640px, 92vw"
                  alt={step.alt}
                  width={2600}
                  height={1700}
                  loading="lazy"
                  className="w-full rounded-[16px] ring-1 ring-white/10"
                />
              </div>
            </div>
          </ScrollStackItem>
        ))}
      </ScrollStack>
    </section>
  )
}
