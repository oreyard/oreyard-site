import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { FaqAccordion } from "@/components/site/faq-accordion"
import Link from "next/link"

import { site } from "@/lib/site"

const link = "text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"

type Question = [question: string, answer: React.ReactNode, plain?: string]

/** Every question; `plain` is the answer as plain text where the answer has links (for search engines). */
export const QUESTIONS: Question[] = [
  [
    "Is Oreyard really free?",
    "Yes. It's free and open source under the GPL. There's no account to make, no ads, and nothing to pay later.",
  ],
  [
    "Do my friends need Oreyard too?",
    "No. Only the person who hosts the world needs it. Your friends play Minecraft as they always do and join your address.",
  ],
  [
    "Do my friends need to have bought Minecraft?",
    "Not if you don't want them to. When you make your world, choose “Some use TLauncher”. Only friends on your list can get in.",
  ],
  [
    "Can friends join from their own homes?",
    <>
      Yes. Friends on your Wi-Fi can join straight away. For everyone else, press From anywhere and approve it once with a
      free{" "}
      <a href={site.playit} target="_blank" rel="noreferrer" className={link}>
        playit.gg
      </a>{" "}
      account. No router settings, no port forwarding.
    </>,
    "Yes. Friends on your Wi-Fi can join straight away. For everyone else, press From anywhere and approve it once with a free playit.gg account. No router settings, no port forwarding.",
  ],
  [
    "What happens to my world when I close Oreyard?",
    "If your world is on, Oreyard asks first: stop it and quit, or keep it running in the tray. Either way it's stopped safely and saved, and a backup is made if anyone played (you can change that).",
  ],
  [
    "Which versions of Minecraft can I use?",
    "Vanilla lists every Minecraft release, newest first. Paper has the versions Paper has made so far, and Oreyard tells you when it's behind.",
  ],
  [
    "Will it slow down my PC?",
    "You choose how much memory your world gets. Home shows how your PC is coping, and says so when the world starts to lag.",
  ],
  [
    "Is there a Mac version?",
    "Yes, since 0.1.11: for macOS 11 or newer, on Apple's chips and Intel. Oreyard isn't signed by Apple, so the first time, macOS won't open it: go to System Settings → Privacy & Security and click Open Anyway.",
  ],
  [
    "Can I bring my single-player world?",
    "Yes. When you make a world, choose “A world you have”. Oreyard lists the worlds on this PC, or you can pick a folder or a zip. It works on a copy, so your single-player world stays as it was.",
  ],
  [
    "Where are my worlds kept?",
    <>
      On your own PC, in <code className="font-mono text-[0.9em] text-foreground/90">~/.local/share/oreyard</code> on Linux,{" "}
      <code className="font-mono text-[0.9em] text-foreground/90">%LOCALAPPDATA%\oreyard</code> on Windows and{" "}
      <code className="font-mono text-[0.9em] text-foreground/90">~/Library/Application Support/oreyard</code> on a Mac. In Settings,
      “Server folder” opens it. Nothing is kept anywhere else.
    </>,
    "On your own PC, in ~/.local/share/oreyard on Linux, %LOCALAPPDATA%\\oreyard on Windows and ~/Library/Application Support/oreyard on a Mac. In Settings, “Server folder” opens it. Nothing is kept anywhere else.",
  ],
  [
    "Can I keep backups in Google Drive?",
    <>
      Yes. Connect your own Google Drive in Settings → Google Drive, and the newest backup of each day goes there by
      itself, so your world is safe even if your PC isn&apos;t. On a new PC, you can bring your world back from it. Oreyard
      can only see the files it puts there. The{" "}
      <Link href="/privacy#google-drive" className={link}>
        privacy page
      </Link>{" "}
      says exactly what it does.
    </>,
    "Yes. Connect your own Google Drive in Settings → Google Drive, and the newest backup of each day goes there by itself, so your world is safe even if your PC isn't. On a new PC, you can bring your world back from it. Oreyard can only see the files it puts there.",
  ],
  [
    "Can I use plugins or mods?",
    "Yes. Make a Fabric world for mods, or a Paper world for plugins, and find them on its Mods or Plugins page: Oreyard puts them in from Modrinth with what they need, and keeps them up to date. Friends get the mods they need as one pack. Any world can also have data packs, a resource pack and a shader.",
  ],
  [
    "How is Oreyard different from Aternos, Minehut or Realms?",
    <>
      They run your world on their own computers, so it's there when your PC is off. In return Aternos has ads and a queue,
      Minehut's free plan is small, and Realms costs money every month. Oreyard runs the world on your own PC: free, no queue,
      no ads, your PC's memory, but it's on only while your PC is on. Compared side by side:{" "}
      <Link href="/learn/aternos-alternative" className={link}>
        Aternos
      </Link>
      ,{" "}
      <Link href="/learn/minehut-alternative" className={link}>
        Minehut
      </Link>
      ,{" "}
      <Link href="/learn/minecraft-realms-alternative" className={link}>
        Realms
      </Link>
      .
    </>,
    "They run your world on their own computers, so it's there when your PC is off. In return Aternos has ads and a queue, Minehut's free plan is small, and Realms costs money every month. Oreyard runs the world on your own PC: free, no queue, no ads, your PC's memory, but it's on only while your PC is on.",
  ],
  [
    "Does Oreyard send anything about me?",
    <>
      Never your name, your chat or your address. It can share anonymous numbers, and you can turn that off in Settings. The{" "}
      <Link href="/privacy" className={link}>
        privacy page
      </Link>{" "}
      says exactly what.
    </>,
    "Never your name, your chat or your address. It can share anonymous numbers, and you can turn that off in Settings. The privacy page says exactly what.",
  ],
]

/** Question and answer as plain text, for structured data and llms.txt. */
export function plainQuestions(count = QUESTIONS.length) {
  return QUESTIONS.slice(0, count).map(([question, answer, plain]) => ({
    question,
    answer: plain ?? (typeof answer === "string" ? answer : ""),
  }))
}

/** The questions as an accordion: all of them, or the first few. */
export function FaqList({ count }: { count?: number }) {
  return (
    <FaqAccordion className="border-t">
      {QUESTIONS.slice(0, count).map(([question, answer]) => (
        <AccordionItem key={question} value={question} className="border-b">
          <AccordionTrigger className="py-6 text-left text-[17px] font-normal tracking-[-0.01em] hover:no-underline">
            {question}
          </AccordionTrigger>
          <AccordionContent className="pb-6 text-[15px] leading-relaxed text-muted-foreground">{answer}</AccordionContent>
        </AccordionItem>
      ))}
    </FaqAccordion>
  )
}

/** Home's short version: the first five, and a way to the rest. */
export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24 sm:px-8 sm:py-28">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
        <div className="flex flex-col gap-4">
          <p className="font-mono text-[12px] tracking-wide text-muted-foreground">FAQ</p>
          <h2 id="faq-title" className="text-[clamp(2.4rem,5.6vw,4.75rem)] leading-[1] font-medium tracking-[-0.04em]">
            Questions.
          </h2>
          <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-muted-foreground">
            Something else on your mind? Ask on{" "}
            <a href={site.discord} target="_blank" rel="noreferrer" data-track="faq-ask-discord" className="text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
              Discord
            </a>{" "}
            or{" "}
            <a href={site.issues} target="_blank" rel="noreferrer" data-track="faq-ask-github" className="text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
              GitHub
            </a>
            .
          </p>
        </div>
        <div>
          <FaqList count={5} />
          <Link href="/faq" data-track="home-all-questions" className="mt-6 inline-block text-[14px] text-muted-foreground hover:text-foreground">
            All {QUESTIONS.length} questions →
          </Link>
        </div>
      </div>
    </section>
  )
}
