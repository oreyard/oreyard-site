import type { Metadata } from "next"

import { JsonLd } from "@/components/site/json-ld"
import { PageHeader, Prose } from "@/components/site/page-header"
import { breadcrumbs, graph, pageMeta } from "@/lib/seo"
import { site } from "@/lib/site"

export const metadata: Metadata = pageMeta({
  title: "Privacy",
  description: "What Oreyard and this website know about you: very little, and exactly what. No cookies; never your name, your chat or your address.",
  path: "/privacy",
  image: "privacy",
})

/** Every place the app talks to, and why. Taken from the app's own code. */
const PLACES: [string, string][] = [
  ["Mojang", "The list of Minecraft versions and the server itself. When you add a friend: their Minecraft ID and skin."],
  ["PaperMC", "Paper's server, if you choose Paper."],
  ["Fabric", "Fabric's server parts, if you choose Fabric."],
  ["Adoptium", "The Java your world runs on."],
  ["Azul", "The Java your world runs on, only when Adoptium can't be reached."],
  ["Modrinth", "Only on a world's Mods, Plugins or Data packs page: what you search for, the mods and packs you add, and their pictures."],
  ["TLauncher", "Skins of friends without a bought Minecraft, only in worlds where “Some use TLauncher” is on."],
  ["GitHub", "Whether there's a new version of Oreyard: when it opens, then every 12 hours."],
  ["playit.gg", "Only after you press “From anywhere” and approve it: it carries your friends' connections to your PC."],
  ["Oreyard's counter", "The anonymous numbers below, if sharing them is on."],
  ["Google Drive", "Only after you connect your Google account and allow it: your backups, kept in your own Drive."],
]

/** What Oreyard does with the one Google permission it asks for. */
const DRIVE_DOES = [
  "Puts your worlds' backups in a folder called “Oreyard backups” in your Drive.",
  "Lists those backups, so you can see them in Oreyard, also on a new PC.",
  "Downloads one when you choose to bring it back.",
  "Deletes the older ones it made, keeping the newest five of each world, so your Drive doesn't fill up.",
  "Shows the email address of the connected Google account in Settings, so you know which one it is.",
]

const SENT = [
  "Oreyard's version, how it was installed, and whether the computer runs Windows, macOS or Linux (with the main version of Windows or macOS).",
  "The PC in broad strokes: how much memory, how many processor cores, the language it's set to.",
  "How many worlds are on right now, how many people are playing on them, and how many can't keep up.",
  "About each world, in broad strokes: Paper, Vanilla or Fabric, the Minecraft version, its memory, its difficulty, how many friends are on its list.",
  "What happened, as counts: a world was made, started, stopped or crashed, a friend joined. And which parts of the app were used, once a day.",
  "How many days since Oreyard was last open, and on how many days of the last week it was.",
]

const NEVER = [
  "Your name, or anyone's name.",
  "Your chat, or anything typed in the console.",
  "Your address, or your world's address.",
  "Your world's name, its files, or its backups.",
  "Whether you or your friends bought Minecraft.",
  "Anything that stays the same between two times Oreyard is open, so nobody can be followed.",
]

export default function PrivacyPage() {
  return (
    <main>
      <JsonLd
        data={graph(breadcrumbs([["Privacy", "/privacy"]]))}
      />
      <PageHeader eyebrow="PRIVACY" title="Your world stays yours." time="night">
        Oreyard runs on your PC, and your worlds, friends and chat stay on it. Here is everything else, plainly.
      </PageHeader>

      <div className="mx-auto max-w-3xl px-5 pb-36 sm:px-8">
        <Prose>
          <h2>This website</h2>
          <p>
            No cookies, and nothing that follows you to other sites. To see what helps people, the site counts visits with{" "}
            <a href="https://umami.is" target="_blank" rel="noreferrer">
              Umami
            </a>
            , through this site&apos;s own address. It counts which pages are read, where visitors came from (the site or
            campaign, never who), country, state and city, browser, system and screen size, how far down a page is read, how
            fast pages load, pages that don&apos;t exist, script errors, and a few
            clicks: downloads (Windows, Mac or Linux, which version), links to other sites (just the site), which of the site&apos;s
            buttons and menu links are used, tasks done in the copy of the app, questions opened, copy buttons pressed, which “can&apos;t join” answer a friend opened on an invite page, and which of the two mod downloads (the .zip or the modpack) a friend chose there. Never what you type, never a friend&apos;s address
            from an invite link, and never your internet address: Umami uses it for the country, state, city and a visitor number
            that changes every month, then drops it. Browsers that ask not to be followed (Do Not Track, Global Privacy
            Control) are not counted at all. Umami&apos;s own{" "}
            <a href="https://umami.is/privacy" target="_blank" rel="noreferrer">
              privacy policy
            </a>{" "}
            covers how it keeps the numbers; it keeps them for six months.
          </p>
          <p>
            An invite to a world with mods or a shader lists them by their Modrinth number. The invite page asks{" "}
            <a href="https://modrinth.com" target="_blank" rel="noreferrer">
              Modrinth
            </a>{" "}
            for their names and pictures, and when you download the mods, your browser fetches them from Modrinth and
            puts them together itself (the shader too). None of it passes through this site.
          </p>
          <p>
            This site also keeps its own copy of those counts, so its owner can read them on a private page: the time, the
            page, the site you came from (its name only), country, state and city, browser, system, phone or computer,
            language, and the clicks above. Never your internet address or your browser&apos;s details: only a code made from
            them that changes every month, so a visit this month can&apos;t be matched with one next month. The copy is kept
            for 13 months; after that, only each day&apos;s totals stay. The same browsers and robots that Umami doesn&apos;t
            count aren&apos;t in it either. Its owner can have these counts sent to their phone (through{" "}
            <a href="https://ntfy.sh" target="_blank" rel="noreferrer">
              ntfy
            </a>
            ), at most like &ldquo;a download from India&rdquo;.
          </p>
          <p>
            The visitor number at the bottom of each page: the first time you open the site, it adds one to a single
            total kept by this site, and your browser keeps your number in its own storage (not a cookie, never sent
            back). Nothing else about you is kept with it. Robots aren&apos;t counted.
          </p>
          <p>
            The fonts and pictures come from this site itself. Downloads come from GitHub, where{" "}
            <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noreferrer">
              GitHub&apos;s privacy statement
            </a>{" "}
            applies. Like any web server, the one this site is on may keep ordinary access logs for a short time.
          </p>

          <h2>What the app talks to</h2>
          <p>Oreyard only goes online for these, and only for the reason given:</p>
        </Prose>

        <dl className="mt-6 divide-y divide-white/[0.07] border-y border-white/[0.07]">
          {PLACES.map(([who, why]) => (
            <div key={who} className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr] sm:gap-6">
              <dt className="text-[15px] font-medium">{who}</dt>
              <dd className="text-[15px] leading-relaxed text-muted-foreground">{why}</dd>
            </div>
          ))}
        </dl>

        <Prose className="mt-16">
          <h2 id="google-drive">Google Drive backups</h2>
          <p>
            Since Oreyard 0.1.8 you can keep your worlds&apos; backups in your own Google Drive, so they&apos;re safe even if
            your PC isn&apos;t. It stays off until you press <strong>Connect</strong> in Settings → Google Drive, sign in to
            Google and allow it. Oreyard never sees your Google password.
          </p>
          <h3>What Oreyard can see</h3>
          <p>
            Oreyard asks Google for one permission only: to see, make and delete the files Oreyard itself puts in your Drive. It
            can&apos;t see, open or change anything else in your Drive. With it, Oreyard:
          </p>
          <ul>
            {DRIVE_DOES.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <h3>Where it goes</h3>
          <p>
            Straight from your PC to your own Drive. There&apos;s no Oreyard server in between, so Oreyard&apos;s maker never
            sees your backups, your Google account or your email address. The key Google gives Oreyard stays on your PC, in a
            file only your user can read, and is only ever sent back to Google. The anonymous numbers never include anything
            from your Google account or your Drive.
          </p>
          <p>
            Nothing from your Google account is sold, shared with anyone, used for ads, or used to train AI. Oreyard&apos;s use
            and transfer to any other app of information received from Google APIs will adhere to the{" "}
            <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements.
          </p>
          <h3>Stopping it</h3>
          <p>
            <strong>Disconnect</strong> in Settings → Google Drive deletes the key from your PC. You can also remove Oreyard&apos;s
            access at any time in your{" "}
            <a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">
              Google account
            </a>
            . Backups already in your Drive stay there until you delete them.
          </p>

          <h2>Anonymous numbers</h2>
          <p>
            To know whether Oreyard works for people, and what breaks, it can share a few numbers. You decide: Settings →{" "}
            <strong>Share anonymous numbers</strong>. It starts on, except in Europe (going by your PC&apos;s time zone), where it starts off until you turn it on.
          </p>
          <h3>What&apos;s sent</h3>
          <ul>
            {SENT.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <h3>What&apos;s never sent</h3>
          <ul>
            {NEVER.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <h3>How it stays anonymous</h3>
          <p>
            Each time Oreyard opens it makes up a new random code, and forgets it when it closes. Instead of an ID, your PC keeps
            a small file, <code>stats.json</code>, with what it has already shared, and only sends what&apos;s new. So nothing is
            counted twice, and nothing can tie two reports to the same person.
          </p>
          <p>
            The counter works out a country and region, and the name of the internet provider, from the connection. It uses the
            internet address itself only to stop one PC sending thousands of reports, and doesn&apos;t keep it.
          </p>

          <h2>Questions</h2>
          <p>
            Oreyard is open source, so all of this can be checked in its code. Ask anything on{" "}
            <a href={site.discord} target="_blank" rel="noreferrer">
              Discord
            </a>{" "}
            or{" "}
            <a href={site.issues} target="_blank" rel="noreferrer">
              GitHub
            </a>
            .
          </p>
          <p className="text-[13px] text-muted-foreground">This page describes Oreyard 0.1.8.</p>
        </Prose>
      </div>
    </main>
  )
}
