import { AppStore } from "@/components/site/app/store"
import { Download } from "@/components/site/download"
import { Faq, plainQuestions } from "@/components/site/faq"
import { Features } from "@/components/site/features"
import { Finale } from "@/components/site/finale"
import { Hero } from "@/components/site/hero"
import { LearnLinks } from "@/components/site/learn-links"
import { JsonLd } from "@/components/site/json-ld"
import { Servers } from "@/components/site/servers"
import { Statement } from "@/components/site/statement"
import { CountTasks } from "@/components/site/try"
import { Steps } from "@/components/site/steps"
import { asset, releases } from "@/lib/release"
import { faqPage, graph, HOME_DESCRIPTION, pageMeta, software } from "@/lib/seo"

export const metadata = pageMeta({
  title: "Oreyard: free Minecraft server for friends, on your PC",
  absolute: true,
  description: HOME_DESCRIPTION,
  path: "",
  keywords: [
    "minecraft server",
    "free minecraft server",
    "mc server",
    "minecraft server for friends",
    "host minecraft server on pc",
    "play minecraft java with friends",
    "minecraft server without port forwarding",
  ],
})

/** Dawn on the land at the top, night at the bottom: the page is a day in the world. */
export default async function Home() {
  const { app, core } = await releases()
  const links = { windows: asset(app, "Setup.exe")?.url, linux: asset(app, ".AppImage")?.url }
  return (
    <main>
      <JsonLd
        data={graph(software(app), faqPage(plainQuestions(5)))}
      />
      {/* The land, then Oreyard built round it: a copy of the app you can use. */}
      <AppStore>
        <Hero version={app.version} releaseUrl={app.url} links={links} />
        <CountTasks />
      </AppStore>
      <Servers />
      <Statement />
      <Download
        version={app.version}
        date={app.date}
        releaseUrl={app.url}
        windows={asset(app, "Setup.exe")}
        linux={asset(app, ".AppImage")}
        cliVersion={core.version}
        cliWindows={asset(core, "windows-x86_64.zip")}
        cliLinux={asset(core, "linux-x86_64.tar.gz")}
      />
      <Steps />
      <Features />
      <LearnLinks />
      <Faq />
      <Finale links={links} />
    </main>
  )
}
