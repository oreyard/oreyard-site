import type { Metadata } from "next"

import Link from "next/link"

import { JsonLd } from "@/components/site/json-ld"
import { PageHeader, Prose } from "@/components/site/page-header"
import { article, breadcrumbs, graph, pageMeta } from "@/lib/seo"
import { site } from "@/lib/site"

export const metadata: Metadata = pageMeta({
  title: "Guide: set up a Minecraft server for your friends",
  description: "How to make a Minecraft Java server with Oreyard, add friends, let them join from anywhere without port forwarding, and keep your world backed up.",
  path: "/guide",
  image: "guide",
  type: "article",
  keywords: ["minecraft server guide", "set up minecraft server", "minecraft server for friends"],
})

const PARTS = [
  ["install", "Install"],
  ["make", "Make your world"],
  ["friends", "Let your friends in"],
  ["anywhere", "Play from anywhere"],
  ["cant-join", "When a friend can't join"],
  ["chat", "Chat and who's here"],
  ["backups", "Backups"],
  ["settings", "Settings"],
  ["closing", "Closing Oreyard"],
] as const

/** A button or label exactly as the app shows it. */
function Ui({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[0.9em] font-medium text-foreground ring-1 ring-white/10">
      {children}
    </span>
  )
}

export default function GuidePage() {
  return (
    <main>
      <JsonLd
        data={graph(
          breadcrumbs([["Guide", "/guide"]]),
          article({
            title: "Guide: set up a Minecraft server for your friends",
            description: "How to make a Minecraft Java server with Oreyard, add friends, let them join from anywhere and keep your world backed up.",
            path: "/guide",
            image: "guide",
            published: "2026-12-13",
            modified: "2026-12-14",
          }),
        )}
      />
      <PageHeader eyebrow="GUIDE" title="From nothing to playing.">
        Everything Oreyard does, in the order you&apos;ll meet it. Words in boxes, like <Ui>From anywhere</Ui>, are
        exactly what you&apos;ll see in the app.
      </PageHeader>

      <div className="mx-auto grid max-w-6xl gap-12 px-5 pb-36 sm:px-8 lg:grid-cols-[13rem_1fr] lg:gap-20">
        <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-4 font-pixel text-[11px] tracking-[0.16em] text-muted-foreground">ON THIS PAGE</p>
          <ol className="flex flex-wrap gap-x-5 gap-y-2 lg:flex-col lg:gap-2.5">
            {PARTS.map(([id, label], index) => (
              <li key={id}>
                <a href={`#${id}`} className="group flex items-baseline gap-3 text-[14px] text-muted-foreground transition-colors hover:text-foreground">
                  <span className="font-mono text-[11px] text-muted-foreground/60 group-hover:text-primary">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <Prose className="max-w-2xl">
          <h2 id="install">Install</h2>
          <p>
            Get the file for your PC from the <Link href="/download">Download page</Link>.
          </p>
          <ul>
            <li>
              <strong>Windows:</strong> double-click <code>Setup.exe</code>. If Windows says it protected your PC, click{" "}
              <Ui>More info</Ui> and then <Ui>Run anyway</Ui>. It installs just for you; no administrator needed.
            </li>
            <li>
              <strong>Mac:</strong> open the <code>.dmg</code> and drag Oreyard to Applications. The first time, macOS
              won&apos;t open it, because it isn&apos;t signed by Apple: go to <Ui>System Settings</Ui> →{" "}
              <Ui>Privacy &amp; Security</Ui> and click <Ui>Open Anyway</Ui> (
              <Link href="/download#mac-warning">how it looks</Link>).
            </li>
            <li>
              <strong>Ubuntu, Debian, Linux Mint, Pop!_OS:</strong> open the <code>.deb</code> to install it.
            </li>
            <li>
              <strong>Fedora, openSUSE:</strong> open the <code>.rpm</code> to install it.
            </li>
            <li>
              <strong>Any other Linux:</strong> allow the <code>.AppImage</code> to run (right-click → Properties →
              Executable), then double-click it. Oreyard adds itself to your apps.
            </li>
          </ul>

          <h2 id="make">Make your world</h2>
          <p>
            The first time, Oreyard asks <Ui>What&apos;s your Minecraft name?</Ui> That makes you the world&apos;s admin and
            the first one on its list. Then <Ui>Make your world</Ui>:
          </p>
          <ol>
            <li>
              Give it a <Ui>Name</Ui>, and choose <Ui>A new world</Ui> or <Ui>A world you have</Ui>. A world you have can be a
              single-player world on this PC, a folder or a zip. Oreyard copies it; the original is never changed.
            </li>
            <li>
              Pick the <Ui>Server type</Ui>: <Ui>Paper</Ui> is faster and runs plugins, <Ui>Vanilla</Ui> is plain Minecraft,
              and <Ui>Fabric</Ui> runs mods.
            </li>
            <li>
              Choose the <Ui>Minecraft version</Ui> your friends play, and how much <Ui>Memory</Ui> the world gets.
            </li>
            <li>
              Answer <Ui>Does everyone own Minecraft?</Ui> If some friends play without a bought copy, choose{" "}
              <Ui>Some use TLauncher</Ui>.
            </li>
          </ol>
          <p>
            Oreyard then fetches Java and Minecraft and builds the world. When it&apos;s ready it shows the address your
            friends type into Minecraft.
          </p>

          <h2 id="friends">Let your friends in</h2>
          <p>
            Only friends on your list can join. Open <Ui>Friends</Ui>, type a <Ui>Friend&apos;s Minecraft name</Ui> and press{" "}
            <Ui>Add friend</Ui>. They can join at once, even while the world is on.
          </p>
          <p>
            If someone who isn&apos;t on the list tries to join, they appear <Ui>At the gate</Ui>. Press <Ui>Let in</Ui> to add
            them, or ignore them.
          </p>
          <p>
            To share the address, press <Ui>Copy</Ui> at the top and send it however you like. Friends on the same Wi-Fi can
            join straight away.
          </p>
          <p>
            Or press <Ui>Invite</Ui> next to it. It copies a short message with the address, the Minecraft version, the
            server type, and a link to a page that shows your friend how to join. If joining fails, that page
            asks what they see and tells them what to do.
          </p>

          <h2 id="anywhere">Play from anywhere</h2>
          <p>
            For friends at their own homes, press <Ui>From anywhere</Ui>. Your browser opens{" "}
            <a href={site.playit} target="_blank" rel="noreferrer">
              playit.gg
            </a>
            , a free service that carries their connection to your PC: make a free account there, or log in, and approve it.
            Back in Oreyard, the address changes to one that works everywhere. No router settings, no port forwarding.
          </p>
          <p>You only do this once. Settings shows the connection, and can disconnect it.</p>

          <h2 id="cant-join">When a friend can&apos;t join</h2>
          <p>
            In <Ui>Friends</Ui>, press <Ui>Friend can&apos;t join?</Ui> Oreyard first checks your world can be reached through
            its address. Then pick what your friend sees in Minecraft, like <Ui>Failed to verify</Ui>,{" "}
            <Ui>Outdated client</Ui> or <Ui>Multiplayer is disabled</Ui>, and it tells you the fix in plain words.{" "}
            <Ui>Copy help</Ui> copies it, ready to send them.
          </p>
          <p>
            Most of the time it&apos;s one of three things: a wrong letter in the address, a different Minecraft version, or
            their name not being on your list yet.
          </p>

          <h2 id="chat">Chat and who&apos;s here</h2>
          <p>
            Home is your world itself: whoever is playing stands round the fire. <Ui>Chat</Ui> shows what everyone said,
            even while you were away, and you can answer from the app. <Ui>Friends</Ui> shows who came, when, and for how
            long.
          </p>
          <p>
            If you turn on <Ui>Show notifications</Ui>, Oreyard tells you when a friend joins or the world is ready, even
            while you&apos;re in the game.
          </p>

          <h2 id="backups">Backups</h2>
          <p>
            Every time the world stops, Oreyard makes a backup if anyone played (<Ui>Back up when it stops</Ui> can change
            that to always or never). <Ui>Keep for</Ui> decides how long they stay: a week, two weeks or a month. The
            newest few are always kept.
          </p>
          <p>
            In <Ui>Backups</Ui>, pick a day and press <Ui>Restore</Ui> to bring the world back to it. Before it does, Oreyard
            saves how things are now, so going back can be undone. <Ui>Back up now</Ui> makes one whenever you like.
          </p>

          <h2 id="settings">Settings</h2>
          <ul>
            <li>
              <strong>Game:</strong> difficulty, the game mode for new friends, and whether <Ui>Friends can hurt each other</Ui>.
            </li>
            <li>
              <strong>Memory:</strong> how much the world gets. Home&apos;s <Ui>This PC</Ui> shows how your PC is coping.
            </li>
            <li>
              <strong>Look:</strong> five themes (Emerald, Diamond, Amethyst, Copper and Quartz, the light one), and less
              motion if you prefer.
            </li>
            <li>
              <strong>Files:</strong> <Ui>Server folder</Ui> and <Ui>World folder</Ui> open them on your PC.
            </li>
            <li>
              <strong>Oreyard:</strong> notifications, and <Ui>Share anonymous numbers</Ui> (see{" "}
              <Link href="/privacy">Privacy</Link>).
            </li>
          </ul>

          <h2 id="closing">Closing Oreyard</h2>
          <p>
            If a world is on when you close the window, Oreyard asks: <Ui>Stop and quit</Ui>, or <Ui>Keep on in the tray</Ui>{" "}
            so friends can keep playing. Either way, the world is always stopped safely and saved. A world that&apos;s off
            just closes.
          </p>
          <p>
            Still stuck? <Link href="/faq">The questions</Link> may have it, or ask on{" "}
            <a href={site.discord} target="_blank" rel="noreferrer" data-track="guide-ask-discord">
              Discord
            </a>{" "}
            or{" "}
            <a href={site.issues} target="_blank" rel="noreferrer">
              GitHub
            </a>
            .
          </p>
        </Prose>
      </div>
    </main>
  )
}
