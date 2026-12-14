import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono, Geist_Pixel } from "next/font/google"

import Noise from "@/components/Noise"
import { CountLinks } from "@/components/site/count-links"
import { CountReading } from "@/components/site/count-reading"
import { Footer } from "@/components/site/footer"
import { Nav } from "@/components/site/nav"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { HOME_DESCRIPTION, graph, organization, pageMeta, website } from "@/lib/seo"
import { site } from "@/lib/site"
import { analytics } from "@/lib/analytics"
import { JsonLd } from "@/components/site/json-ld"
import { SiteOnly } from "@/components/site/site-only"

import "./globals.css"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })
// ELSH (0–100) changes the shape of the pixels; the footer's name uses it.
const geistPixel = Geist_Pixel({ variable: "--font-geist-pixel", subsets: ["latin"], axes: ["ELSH"] })

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  ...pageMeta({
    title: "Oreyard: free Minecraft server for friends, on your PC",
    absolute: true,
    description: HOME_DESCRIPTION,
    path: "",
  }),
  title: { default: "Oreyard: free Minecraft server for friends, on your PC", template: "%s · Oreyard" },
  applicationName: "Oreyard",
  category: "games",
  creator: "Oreyard",
  publisher: "Oreyard",
  formatDetection: { telephone: false, address: false, email: false },
  alternates: {
    canonical: "/",
    types: { "application/rss+xml": [{ url: "/changelog/feed.xml", title: "Oreyard releases" }] },
  },
  // Set these when building, from Google Search Console and Bing Webmaster Tools.
  // Codes that show search engines this site is ours. Public by design: they are in every page's head.
  // Google needs none: it trusts the DNS record of suraniharsh.com.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION ?? "A209B331DD9EBF2D7665D785FF2C1F95" },
  },
}

export const viewport: Viewport = {
  themeColor: "#070908",
  colorScheme: "dark",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`dark ${geistSans.variable} ${geistMono.variable} ${geistPixel.variable} antialiased`}>
      {analytics.websiteId && (
        <head>
          {/* A browser that asks not to be followed (Global Privacy Control) is never counted, nor is the admin panel. */}
          <script
            dangerouslySetInnerHTML={{
              __html:
                "window.oreyardBeforeSend=function(t,p){return navigator.globalPrivacyControl||/^\\/admin(\\/|$)/.test(location.pathname)?false:p}",
            }}
          />
          {/* The visit counter (see ANALYTICS.md). Never the part after #: an invite link keeps a friend's address there. */}
          <script
            defer
            src={analytics.script}
            data-website-id={analytics.websiteId}
            data-host-url={analytics.host}
            data-domains={analytics.domain}
            data-exclude-hash="true"
            data-do-not-track="true"
            data-before-send="oreyardBeforeSend"
            data-performance="true"
            data-errors="true"
          />
        </head>
      )}
      <body className="min-h-svh bg-background font-sans text-foreground">
        <SiteOnly>
          <JsonLd data={graph(organization(), website())} />
        </SiteOnly>
        <TooltipProvider delayDuration={300}>
          <SiteOnly>
            <Nav />
          </SiteOnly>
          {children}
          <SiteOnly>
            <Footer />
          </SiteOnly>
        </TooltipProvider>
        <Toaster position="bottom-center" />
        {analytics.websiteId && (
          <SiteOnly>
            <CountLinks />
            <CountReading />
          </SiteOnly>
        )}
        {/* A whisper of film grain over everything, so flat colours feel like a surface. */}
        <SiteOnly>
          <Noise opacity={0.035} fps={12} fixed zIndex={60} />
        </SiteOnly>
        {/* The bottom edge of the screen softens, so the page seems to go on under it. */}
      </body>
    </html>
  )
}
