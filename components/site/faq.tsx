import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { site } from "@/lib/site"

const QUESTIONS: [string, React.ReactNode][] = [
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
      <a href={site.playit} target="_blank" rel="noreferrer" className="text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
        playit.gg
      </a>{" "}
      account. No router settings, no port forwarding.
    </>,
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
    "Not yet. Oreyard runs on Linux and Windows today.",
  ],
]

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
            Something else on your mind?{" "}
            <a href={site.issues} target="_blank" rel="noreferrer" className="text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">
              Ask on GitHub
            </a>
            .
          </p>
        </div>
        <Accordion type="single" collapsible className="border-t">
          {QUESTIONS.map(([question, answer]) => (
            <AccordionItem key={question} value={question} className="border-b">
              <AccordionTrigger className="py-6 text-left text-[17px] font-normal tracking-[-0.01em] hover:no-underline">
                {question}
              </AccordionTrigger>
              <AccordionContent className="pb-6 text-[15px] leading-relaxed text-muted-foreground">{answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
