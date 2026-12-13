import { Crowd } from "@/components/site/crowd"
import { Download } from "@/components/site/download"
import { Faq } from "@/components/site/faq"
import { Features } from "@/components/site/features"
import { Finale } from "@/components/site/finale"
import { Footer } from "@/components/site/footer"
import { Hero } from "@/components/site/hero"
import { Nav } from "@/components/site/nav"
import { Showcase } from "@/components/site/showcase"
import { Statement } from "@/components/site/statement"
import { Steps } from "@/components/site/steps"
import { Why } from "@/components/site/why"
import { asset, releases } from "@/lib/release"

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
        <Showcase />
        <Crowd />
        <Statement />
        <Steps />
        <Features />
        <Why />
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
