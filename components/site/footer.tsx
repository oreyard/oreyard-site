import { Logo } from "@/components/site/brand"
import { site } from "@/lib/site"

const COLUMNS = [
  {
    title: "Oreyard",
    links: [
      ["How it works", "#how"],
      ["Features", "#features"],
      ["Download", "#download"],
      ["FAQ", "#faq"],
    ],
  },
  {
    title: "Project",
    links: [
      ["GitHub", site.github],
      ["Oreyard Core", site.core],
      ["Releases", site.releases],
      ["Report a problem", site.issues],
    ],
  },
  {
    title: "Legal",
    links: [
      ["License", site.license],
      ["Third-party notices", site.notices],
      ["This site's notices", "/third-party-notices.txt"],
    ],
  },
] as const

export function Footer() {
  return (
    <footer className="relative border-t">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 pt-16 pb-10 sm:px-8 md:grid-cols-[1.4fr_2fr]">
        <div className="flex flex-col gap-4">
          <Logo />
          <p className="max-w-xs text-[14px] leading-relaxed text-muted-foreground">
            A home for your Minecraft world, on your own PC.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="mb-4 text-[12px] font-medium text-foreground">{column.title}</h3>
              <ul className="flex flex-col gap-2.5">
                {column.links.map(([label, href]) => (
                  <li key={label}>
                    <a
                      href={href}
                      {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
                      className="text-[14px] text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="rule-x" />
        <div className="flex flex-col gap-2 py-8 text-[12.5px] leading-relaxed text-muted-foreground/80 md:flex-row md:justify-between md:gap-10">
          <p className="max-w-xl">
            Oreyard is free software under the GNU General Public License, version 3 or later. It is not an official
            Minecraft product, and is not approved by or associated with Mojang or Microsoft.
          </p>
          <p className="shrink-0">The people on this page are made up.</p>
        </div>
      </div>
      {/* The name, big, sinking into the ground. */}
      <div aria-hidden className="pointer-events-none overflow-hidden select-none">
        <p className="-mb-[0.22em] text-center text-[clamp(5rem,23vw,21rem)] leading-none font-semibold tracking-[-0.07em] bg-gradient-to-b from-foreground/[0.13] to-transparent to-[85%] bg-clip-text text-transparent">
          Oreyard
        </p>
      </div>
    </footer>
  )
}
