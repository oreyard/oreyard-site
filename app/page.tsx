import { Demos } from "@/components/site/demos"
import { Expand } from "@/components/site/expand"
import { Faq } from "@/components/site/faq"
import { Features } from "@/components/site/features"
import { Finale } from "@/components/site/finale"
import { Hero } from "@/components/site/hero"
import { Statement } from "@/components/site/statement"
import { Steps } from "@/components/site/steps"
import { Themes } from "@/components/site/themes"
import { asset, releases } from "@/lib/release"

/** Dawn on the land at the top, night at the bottom: the page is a day in the world. */
export default async function Home() {
  const { app } = await releases()
  const links = { windows: asset(app, "Setup.exe")?.url, linux: asset(app, ".AppImage")?.url }
  return (
    <main>
      <Hero version={app.version} releaseUrl={app.url} links={links} />
      <Expand />
      <Statement />
      <Steps />
      <Demos />
      <Themes />
      <Features />
      <Faq />
      <Finale links={links} />
    </main>
  )
}
