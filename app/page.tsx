import { Crowd } from "@/components/site/crowd"
import { Demos } from "@/components/site/demos"
import { Download } from "@/components/site/download"
import { Expand } from "@/components/site/expand"
import { Faq } from "@/components/site/faq"
import { Features } from "@/components/site/features"
import { Finale } from "@/components/site/finale"
import { Footer } from "@/components/site/footer"
import { Hero } from "@/components/site/hero"
import { Nav } from "@/components/site/nav"
import { Statement } from "@/components/site/statement"
import { Steps } from "@/components/site/steps"
import { Themes } from "@/components/site/themes"
import { asset, releases } from "@/lib/release"

/** Dawn on the land at the top, night at the bottom: the page is a day in the world. */
export default async function Home() {
  const { app, core } = await releases()
  const windows = asset(app, "Setup.exe")
  const linux = asset(app, ".AppImage")
  const links = { windows: windows?.url, linux: linux?.url }
  return (
    <>
      <Nav />
      <main>
        <Hero version={app.version} releaseUrl={app.url} links={links} />
        <Expand />
        <Crowd />
        <Statement />
        <Steps />
        <Demos />
        <Themes />
        <Features />
        <Download
          version={app.version}
          date={app.date}
          releaseUrl={app.url}
          windows={windows}
          linux={linux}
          cliVersion={core.version}
          cliWindows={asset(core, "windows-x86_64.zip")}
          cliLinux={asset(core, "linux-x86_64.tar.gz")}
        />
        <Faq />
        <Finale links={links} />
      </main>
      <Footer />
    </>
  )
}
