"use client"

import { useEffect, useRef, useState } from "react"

import DecryptedText from "@/components/DecryptedText"
import { cn } from "@/lib/utils"

const STEPS = [
  {
    number: "0001",
    title: "Make a world",
    text: "Pick a name, a Minecraft version, and Paper or Vanilla. Oreyard fetches the right Java and the server for you. Already have a world from single player? Bring it along.",
    shot: "setup",
    alt: "Making a world: name, who owns Minecraft, server type, memory and version.",
  },
  {
    number: "0010",
    title: "Let your friends in",
    text: "Add them by their Minecraft name and share one address. On your Wi-Fi it works at once, and From anywhere opens your world to friends in other homes too.",
    shot: "friends",
    alt: "Friends: who's on, who came today, and adding someone by name.",
  },
  {
    number: "0011",
    title: "Play together",
    text: "See who's here and what they say, and answer right from the app. Oreyard taps you on the shoulder when a friend joins, even while you're in the game.",
    shot: "chat",
    alt: "Chat: messages from friends in the world, with a box to reply.",
  },
  {
    number: "0100",
    title: "Never lose a build",
    text: "A backup after every time you play, kept for a week, two or a month: you choose. Something broke? Bring back yesterday's world with one click.",
    shot: "backups",
    alt: "Backups: your world is safe, with a list of backups by day and a Restore button.",
  },
] as const

function Shot({ shot, alt, className }: { shot: string; alt: string; className?: string }) {
  return (
    <img
      src={`/shots/${shot}.webp`}
      srcSet={`/shots/${shot}-1300.webp 1300w, /shots/${shot}.webp 2600w`}
      sizes="(min-width: 1024px) 620px, 92vw"
      alt={alt}
      width={2600}
      height={1700}
      loading="lazy"
      className={className}
    />
  )
}

/** Four steps on the left; on the right, the app as it looks at the step you're reading. */
export function Steps() {
  const [active, setActive] = useState(0)
  const refs = useRef<(HTMLElement | null)[]>([])
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index))
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    )
    refs.current.forEach((el) => el && observer.observe(el))
    return () => observer.disconnect()
  }, [])

  return (
    <section id="how" aria-labelledby="how-title" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24 sm:px-8 sm:py-28">
      <div className="mb-16 flex flex-col gap-4 sm:mb-24">
        <p className="font-mono text-[12px] tracking-wide text-muted-foreground">HOW IT WORKS</p>
        <h2 id="how-title" className="max-w-3xl text-[clamp(2.4rem,5.6vw,4.75rem)] leading-[1] font-medium tracking-[-0.04em] text-balance">
          From nothing to playing in a few minutes.
        </h2>
      </div>

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-16">
        <ol className="flex flex-col">
          {STEPS.map((step, index) => (
            <li
              key={step.number}
              ref={(el) => {
                refs.current[index] = el
              }}
              data-index={index}
              className="grid grid-cols-[56px_1fr] gap-x-4 py-10 lg:min-h-[62vh] lg:py-0 lg:pt-[18vh] lg:first:pt-[6vh]"
            >
              <span className="pt-3 font-mono text-[12px] text-muted-foreground tabular" aria-hidden>
                <DecryptedText text={step.number} characters="01" animateOn="view" sequential revealDirection="end" speed={60} />
              </span>
              <div
                className={cn(
                  "transition-[opacity,filter] duration-500",
                  active === index ? "opacity-100" : "lg:opacity-35 lg:blur-[0.3px]",
                )}
              >
                <h3 className="text-[clamp(1.8rem,3.2vw,2.75rem)] leading-[1.05] font-normal tracking-[-0.03em]">{step.title}</h3>
                <p className="mt-4 max-w-md text-[16px] leading-relaxed text-muted-foreground">{step.text}</p>
                <div className="mt-8 overflow-hidden rounded-xl border border-white/10 lg:hidden">
                  <Shot shot={step.shot} alt={step.alt} className="w-full" />
                </div>
              </div>
            </li>
          ))}
        </ol>

        {/* The screen that stays while the steps go by. */}
        <div className="relative hidden lg:block">
          <div className="sticky top-[calc(50vh-230px)]">
            <div className="dot-bg relative overflow-hidden rounded-[22px] border bg-card p-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="font-mono text-[11px] tracking-wide text-muted-foreground">{STEPS[active].title.toUpperCase()}</span>
                <span className="font-mono text-[28px] leading-none tracking-[-0.02em] tabular" aria-hidden>
                  {STEPS[active].number.split("").map((digit, i) => (
                    <span key={i} className={digit === "1" ? "text-foreground" : "text-foreground/20"}>
                      {digit}
                    </span>
                  ))}
                </span>
              </div>
              <div className="relative overflow-hidden rounded-xl border border-white/10" style={{ aspectRatio: "1300 / 850" }}>
                {STEPS.map((step, index) => (
                  <Shot
                    key={step.shot}
                    shot={step.shot}
                    alt={index === active ? step.alt : ""}
                    className={cn(
                      "absolute inset-0 size-full object-cover transition-[opacity,transform] duration-700 ease-out",
                      index === active ? "scale-100 opacity-100" : "scale-[1.02] opacity-0",
                    )}
                  />
                ))}
              </div>
              <div className="mt-4 flex gap-1.5" aria-hidden>
                {STEPS.map((step, index) => (
                  <span
                    key={step.number}
                    className={cn("h-1 flex-1 rounded-full transition-colors duration-500", index <= active ? "bg-primary" : "bg-foreground/10")}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
