import {
  Archive, ArchiveRestore, Bell, Box, Cloud, Cpu, Globe, Keyboard, MessageSquare, MonitorSmartphone, Moon, Palette,
  Power, ShieldCheck, SlidersHorizontal, Sparkles, UserCheck, UserPlus, Users, Wifi, Wrench, CircleHelp, Copy, Send,
  Blocks, Puzzle, Package, Image, Sun,
  type LucideIcon,
} from "lucide-react"


/** An item with `true` at the end isn't in the app yet: it shows as Soon. */
type Group = { title: string; items: [LucideIcon, string, soon?: boolean][] }

/** Only what the app really does today, and the few things marked Soon. */
const GROUPS: Group[] = [
  {
    title: "Worlds",
    items: [
      [Box, "Paper, Vanilla or Fabric"],
      [Sparkles, "Pick your Minecraft version"],
      [ArchiveRestore, "Bring a world from single player"],
      [SlidersHorizontal, "Choose how much memory it gets"],
    ],
  },
  {
    title: "Mods and more",
    items: [
      [Blocks, "Mods from Modrinth, with what they need"],
      [Puzzle, "Plugins for Paper worlds"],
      [Package, "One pack of mods for your friends"],
      [Sun, "Shaders, turned on in that pack"],
      [Image, "Data packs and a resource pack"],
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
      [Send, "An invite with a how-to-join page"],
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
      [Cloud, "Backups in your own Google Drive"],
    ],
  },
  {
    title: "Make it yours",
    items: [
      [Palette, "Five themes, one of them light"],
      [Keyboard, "Every button works by keyboard"],
      [Cpu, "Shows how your PC is coping"],
      [MonitorSmartphone, "Windows, Mac and Linux"],
    ],
  },
]

/** Everything, listed plainly: for people who want the whole picture before they download. */
export function Features() {
  return (
    <section aria-labelledby="all-title" className="mx-auto max-w-6xl px-5 pb-28 sm:px-8 sm:pb-36">
      <div className="border-t border-white/[0.07] pt-14">
        <h2 id="all-title" className="mb-12 font-pixel text-[13px] tracking-[0.14em] text-muted-foreground">
          EVERYTHING ELSE
        </h2>
        <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="mb-4 text-[15px] font-semibold">{group.title}</h3>
              <ul className="flex flex-col gap-3">
                {group.items.map(([Icon, label, soon]) => (
                  <li key={label} className="flex items-center gap-3 text-[15px] text-muted-foreground">
                    <Icon className="size-4 shrink-0 text-primary/80" strokeWidth={1.75} />
                    {label}
                    {soon && <span className="font-pixel text-[9px] tracking-[0.14em] text-primary/70 uppercase">Soon</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
