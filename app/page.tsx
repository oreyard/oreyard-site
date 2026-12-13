import { AppStore } from "@/components/site/app/store"
import { Faq } from "@/components/site/faq"
import { Features } from "@/components/site/features"
import { Finale } from "@/components/site/finale"
import { Hero } from "@/components/site/hero"
import { Statement } from "@/components/site/statement"
import { Steps } from "@/components/site/steps"
import { asset, releases } from "@/lib/release"

/** Dawn on the land at the top, night at the bottom: the page is a day in the world. */
export default async function Home() {
  const { app } = await releases()
  const links = { windows: asset(app, "Setup.exe")?.url, linux: asset(app, ".AppImage")?.url }
  return (
    <main>
      {/* The land, then Oreyard built round it: a copy of the app you can use. */}
      <AppStore>
        <Hero version={app.version} releaseUrl={app.url} links={links} />
      </AppStore>
      <Statement />
      <Steps />
      <Features />
      <Faq />
      <Finale links={links} />
    </main>
  )
}
