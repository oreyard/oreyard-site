import { ArrowUpRight } from "lucide-react";

import { DiscordIcon, GitHubIcon, Logo } from "@/components/site/brand";
import { FooterName } from "@/components/site/footer-name";
import { VisitorNumber } from "@/components/site/visitor-number";
import { articles, comparisons } from "@/lib/learn";
import { day, releases } from "@/lib/release";
import { site } from "@/lib/site";

const COLUMNS = [
  {
    title: "Oreyard",
    links: [
      ["Download", "/download"],
      ["Guide", "/guide"],
      ["Changelog", "/changelog"],
      ["Questions", "/faq"],
    ],
  },
  {
    title: "Project",
    links: [
      ["Discord", site.discord],
      ["GitHub", site.github],
      ["Oreyard Core", site.core],
      ["Report a problem", site.issues],
    ],
  },
  {
    title: "Legal",
    links: [
      ["Privacy", "/privacy"],
      ["License", site.license],
      ["Third-party notices", site.notices],
      ["This site's notices", "/third-party-notices.txt"],
    ],
  },
] as const;

/** The most-read guides, and the way to all of them. */
function learnColumn() {
  const top = [
    "how-to-make-a-minecraft-server",
    "play-minecraft-java-with-friends",
    "friend-cant-join-minecraft-server",
    "minecraft-server-without-port-forwarding",
  ];
  const links = articles()
    .filter((a) => top.includes(a.slug))
    .map((a) => [a.short, `/learn/${a.slug}`] as const);
  return {
    title: "Learn",
    links: [...links, ["All guides", "/learn"] as const],
  };
}

/** Every comparison, so each page links to them: people search for "an alternative to" what they use now. */
function compareColumn() {
  return {
    title: "Compare",
    links: comparisons().map((a) => [a.short, `/learn/${a.slug}`] as const),
  };
}

export async function Footer() {
  const { app } = await releases();
  return (
    <footer className="relative border-t">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 pt-16 pb-10 sm:px-8 md:grid-cols-[1fr_2.6fr]">
        <div className="flex flex-col gap-4">
          <Logo />
          <p className="max-w-xs text-[14px] leading-relaxed text-muted-foreground">
            A home for your Minecraft world, on your own PC.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <a
              href="/changelog"
              className="group inline-flex h-8 items-center gap-2 rounded-full bg-white/[0.04] pr-3 pl-1 text-[13px] text-muted-foreground ring-1 ring-white/10 transition-colors hover:text-foreground"
            >
              {app.version && (
                <span className="rounded-full bg-primary px-2 py-0.5 font-pixel text-[11px] text-primary-foreground">
                  v{app.version}
                </span>
              )}
              <span className={app.version ? "" : "pl-2"}>
                {app.date ? `Out ${day(app.date)}` : "What's new"}
              </span>
            </a>
            {/* Source and Discord stay together when the row wraps. */}
            <span className="flex gap-2">
              <a
                href={site.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-2 rounded-full px-3 text-[13px] text-muted-foreground ring-1 ring-white/10 transition-colors hover:text-foreground"
              >
                <GitHubIcon className="size-3.5" />
                Source
                <ArrowUpRight className="size-3 opacity-60" />
              </a>
              <a
                href={site.discord}
                target="_blank"
                rel="noreferrer"
                data-track="footer-discord-pill"
                className="inline-flex h-8 items-center gap-2 rounded-full px-3 text-[13px] text-muted-foreground ring-1 ring-white/10 transition-colors hover:text-foreground"
              >
                <DiscordIcon className="size-3.5" />
                Discord
                <ArrowUpRight className="size-3 opacity-60" />
              </a>
            </span>
          </div>
          <VisitorNumber />
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
          {[learnColumn(), compareColumn(), ...COLUMNS].map((column) => (
            <div key={column.title}>
              <h3 className="mb-4 text-[12px] font-medium text-foreground">
                {column.title}
              </h3>
              <ul className="flex flex-col gap-2.5">
                {column.links.map(([label, href]) => (
                  <li key={label}>
                    <a
                      href={href}
                      {...(href.startsWith("http")
                        ? { target: "_blank", rel: "noreferrer" }
                        : {})}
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
            Oreyard is free software under the GNU General Public License,
            version 3 or later. It is not an official Minecraft product, and is
            not approved by or associated with Mojang or Microsoft.
          </p>
          <p className="shrink-0">The people on this page are made up.</p>
        </div>
      </div>
      <FooterName />
    </footer>
  );
}
