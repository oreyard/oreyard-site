import {
  Archive, ArchiveRestore, Bell, Box, Cpu, Globe, Keyboard, MessageSquare, MonitorSmartphone, Moon, Palette,
  Power, ShieldCheck, SlidersHorizontal, Sparkles, UserCheck, UserPlus, Users, Wifi, Wrench, CircleHelp, Copy,
  type LucideIcon,
} from "lucide-react"

import SpotlightCard from "@/components/SpotlightCard"

type Group = { title: string; items: [LucideIcon, string][] }

/** Only what the app really does today. */
const GROUPS: Group[] = [
  {
    title: "Worlds",
    items: [
      [Box, "Paper or Vanilla"],
      [Sparkles, "Pick your Minecraft version"],
      [ArchiveRestore, "Bring a world from single player"],
      [SlidersHorizontal, "Choose how much memory it gets"],
    ],
  },
  {
    title: "Friends",
    items: [
      [UserPlus, "Add a friend by their name"],
      [UserCheck, "Friends without a bought Minecraft"],
      [CircleHelp, "Tells you why someone can't join"],
      [Users, "Their real faces and skins"],
    ],
  },
  {
    title: "Getting in",
    items: [
      [Wifi, "An address for your Wi-Fi"],
      [Globe, "From anywhere, through playit.gg"],
      [Copy, "One address to copy and share"],
      [Wrench, "Java and the server, set up for you"],
    ],
  },
  {
    title: "Together",
    items: [
      [MessageSquare, "Chat with everyone from the app"],
      [Users, "Who's on, and for how long"],
      [Bell, "A note when a friend joins"],
      [Power, "Lives in the tray while you play"],
    ],
  },
  {
    title: "Safe",
    items: [
      [Archive, "A backup after every session"],
      [ShieldCheck, "Kept for a week, two or a month"],
      [ArchiveRestore, "Bring back any day in one click"],
      [Moon, "Always stops the world safely"],
    ],
  },
  {
    title: "Make it yours",
    items: [
      [Palette, "Five themes, one of them light"],
      [Keyboard, "Every button works by keyboard"],
      [Cpu, "Shows how your PC is coping"],
      [MonitorSmartphone, "Linux and Windows"],
    ],
  },
]

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24 sm:px-8 sm:py-28">
      <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="flex flex-col gap-4">
          <p className="font-mono text-[12px] tracking-wide text-muted-foreground">FEATURES</p>
          <h2 id="features-title" className="text-[clamp(2.4rem,5.6vw,4.75rem)] leading-[1] font-medium tracking-[-0.04em]">
            Everything a world needs.
          </h2>
        </div>
        <p className="max-w-sm text-[16px] leading-relaxed text-muted-foreground">
          No config files, no commands, no port forwarding guides. Just the things you&rsquo;d otherwise
          have to look up.
        </p>
      </div>
      <div className="grid overflow-hidden rounded-[22px] border bg-border sm:grid-cols-2 lg:grid-cols-3 [&>*]:rounded-none" style={{ gap: 1 }}>
        {GROUPS.map((group) => (
          <SpotlightCard
            key={group.title}
            spotlightColor="#5fc655"
            intensity={0.5}
            spotlightSize={420}
            borderGlow={0}
            className="p-7 shadow-none sm:p-8"
            style={{ "--spotlight-card-surface": "#0b0e0d" } as React.CSSProperties}
          >
            <h3 className="mb-5 text-[13px] font-medium text-foreground">{group.title}</h3>
            <ul className="flex flex-col gap-3.5">
              {group.items.map(([Icon, label]) => (
                <li key={label} className="flex items-center gap-3 text-[15px] text-muted-foreground">
                  <Icon className="size-4 shrink-0 text-foreground/55" strokeWidth={1.75} />
                  {label}
                </li>
              ))}
            </ul>
          </SpotlightCard>
        ))}
      </div>
    </section>
  )
}
