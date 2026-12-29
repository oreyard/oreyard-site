import type { Metadata } from "next"

import { Download } from "@/components/site/download"
import { JsonLd } from "@/components/site/json-ld"
import { PageHeader } from "@/components/site/page-header"
import { MacWarning } from "@/components/site/mac-warning"
import { WindowsWarning } from "@/components/site/windows-warning"
import { asset, day, history, megabytes, releases } from "@/lib/release"
import { breadcrumbs, graph, pageMeta, software } from "@/lib/seo"
import { site } from "@/lib/site"

export const metadata: Metadata = pageMeta({
  title: "Download the free Minecraft server app for Windows, Mac and Linux",
  description: "Download Oreyard, the free and open-source app that runs a Minecraft Java server on your computer. For Windows 11, macOS and Linux. Friends join without port forwarding.",
  path: "/download",
  image: "download",
  keywords: ["download minecraft server", "minecraft server app", "minecraft server windows", "minecraft server mac", "minecraft server linux", "free minecraft server"],
})

const NEEDS: [string, string][] = [
  ["Windows", "Windows 11, 64-bit. Windows 10 should work too, but hasn't been tested yet."],
  ["Mac", "macOS 11 Big Sur or newer, on Apple's chips or Intel: one .dmg for both. A new version shows a button in the app that opens its download page."],
  ["Linux", "A 64-bit distribution from 2022 or newer: Ubuntu 22.04, Debian 12, Fedora 36 or later. The .deb and .rpm are installed on Ubuntu, Debian, Fedora and openSUSE, and the AppImage opened on Arch too, before each release goes out."],
  ["Java", "Nothing to install. Oreyard fetches a safe Java for your world by itself."],
  ["Internet", "To download Minecraft and Java the first time, and while friends who bought Minecraft play."],
  ["Your friends", "Only Minecraft: Java Edition. They don't need Oreyard."],
]

/** The files of a release worth listing, and what to call them. Older releases only have the first two. */
const KINDS: [string, string][] = [
  ["Setup.exe", "Windows"],
  [".dmg", "Mac"],
  [".AppImage", "AppImage"],
  [".deb", ".deb"],
  [".rpm", ".rpm"],
]

const COMMANDS: [string, string][] = [
  ["oreyard --help", "everything it can do; oreyard on its own opens the app"],
  ["oreyard new survival", "makes a world; asks for the type, the version and Mojang's EULA"],
  ["oreyard run survival", "starts it, with its console; Ctrl+C stops it safely"],
  ["oreyard backup survival", "packs the world into a dated backup"],
  ["oreyard restore survival", "lists the backups, and puts one back"],
  ["oreyard list", "every world, and whether it's running"],
]

export default async function DownloadPage() {
  const [{ app }, all] = await Promise.all([releases(), history("oreyard/oreyard")])
  // A release whose Mac build failed comes out without the .dmg: then the page doesn't offer one.
  const mac = asset(app, ".dmg")
  return (
    <main>
      <JsonLd
        data={graph(breadcrumbs([["Download", "/download"]]), software(app))}
      />
      <PageHeader eyebrow="DOWNLOAD" title="Get Oreyard.">
        Free and open source, for {mac ? "Windows, Mac and Linux" : "Windows and Linux"}.{app.version && ` Version ${app.version}, from ${day(app.date)}.`}
      </PageHeader>

      <Download
        heading={false}
        version={app.version}
        date={app.date}
        releaseUrl={app.url}
        windows={asset(app, "Setup.exe")}
        linux={asset(app, ".AppImage")}
        deb={asset(app, ".deb")}
        rpm={asset(app, ".rpm")}
        mac={mac}
      />

      <WindowsWarning version={app.version} releaseUrl={app.url} />
      {mac && <MacWarning version={app.version} releaseUrl={app.url} />}

      <div className="mx-auto grid max-w-6xl gap-20 px-5 pb-32 sm:px-8 lg:grid-cols-[1fr_1.4fr] lg:gap-24">
        <section aria-labelledby="needs">
          <h2 id="needs" className="mb-8 text-[28px] font-semibold tracking-[-0.03em]">What your computer needs</h2>
          <dl className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
            {NEEDS.filter(([what]) => mac || what !== "Mac").map(([what, text]) => (
              <div key={what} className="grid gap-1 py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
                <dt className="text-[14px] font-medium">{what}</dt>
                <dd className="text-[14px] leading-relaxed text-muted-foreground">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="cli">
          <h2 id="cli" className="mb-3 text-[28px] font-semibold tracking-[-0.03em]">The command line</h2>
          <p className="mb-8 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
            Oreyard is also the <code className="font-mono text-foreground/90">oreyard</code> command, with nothing else to
            install. The Windows installer, the .deb and the .rpm put it in your terminal; the AppImage does once you&rsquo;ve
            opened it{mac && "; on a Mac it’s inside the app"}. For servers without a screen, or if you like a terminal.
          </p>
          <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0f0d]">
            <div className="flex items-center gap-1.5 border-b border-white/[0.06] px-4 py-3">
              <span className="size-2.5 rounded-full bg-white/10" />
              <span className="size-2.5 rounded-full bg-white/10" />
              <span className="size-2.5 rounded-full bg-white/10" />
            </div>
            <ul className="flex flex-col gap-3 p-5 font-mono text-[13px] leading-relaxed">
              {COMMANDS.map(([command, what]) => (
                <li key={command}>
                  <span className="text-primary">$</span> <span className="text-foreground">{command}</span>
                  <span className="block pl-4 text-muted-foreground/80"># {what}</span>
                </li>
              ))}
            </ul>
          </div>
          {mac && (
            <div className="mt-6 max-w-lg text-[14px] leading-relaxed text-muted-foreground">
              <p>
                On a Mac, the command is the program inside the app. To type just{" "}
                <code className="font-mono text-foreground/90">oreyard</code>, link it once in Terminal, with your Mac&rsquo;s password:
              </p>
              <pre className="mt-3 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0b0f0d] p-4 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap break-all text-foreground/90">
                {"sudo mkdir -p /usr/local/bin\nsudo ln -s /Applications/Oreyard.app/Contents/MacOS/Oreyard /usr/local/bin/oreyard"}
              </pre>
              <p className="mt-3">
                Or run it where it is:{" "}
                <code className="font-mono break-all text-foreground/90">/Applications/Oreyard.app/Contents/MacOS/Oreyard --help</code>
              </p>
            </div>
          )}
        </section>
      </div>

      <section aria-labelledby="versions" className="mx-auto max-w-6xl px-5 pb-36 sm:px-8">
        <div className="mb-8 flex items-end justify-between gap-6">
          <h2 id="versions" className="text-[28px] font-semibold tracking-[-0.03em]">Every version</h2>
          <a href={site.releases} target="_blank" rel="noreferrer" className="text-[14px] text-muted-foreground hover:text-foreground">
            On GitHub ↗
          </a>
        </div>
        {all.length === 0 ? (
          <p className="text-muted-foreground">
            The list couldn&apos;t be loaded. Every version is on{" "}
            <a href={site.releases} className="text-foreground underline underline-offset-4">GitHub</a>.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
            {all.map((release) => (
              <div key={release.version} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-baseline gap-4">
                  <span className="w-16 font-mono text-[15px] text-foreground">{release.version}</span>
                  <span className="text-[13px] text-muted-foreground">{day(release.date)}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {KINDS.flatMap(([end]) => release.assets.filter((file) => file.name.endsWith(end)))
                    .map((file) => (
                      <a
                        key={file.name}
                        href={file.url}
                        className="rounded-lg border border-white/[0.08] px-3 py-1.5 font-mono text-[12px] text-muted-foreground transition-colors hover:border-white/20 hover:text-foreground"
                      >
                        {KINDS.find(([end]) => file.name.endsWith(end))?.[1]} · {megabytes(file.size)}
                      </a>
                    ))}
                  <a href={`/changelog#v${release.version}`} className="px-2 py-1.5 text-[12px] text-muted-foreground hover:text-foreground">
                    What changed
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
