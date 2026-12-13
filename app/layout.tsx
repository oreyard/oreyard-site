import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono, Geist_Pixel } from "next/font/google"

import GradualBlur from "@/components/GradualBlur"
import Noise from "@/components/Noise"
import { Footer } from "@/components/site/footer"
import { Nav } from "@/components/site/nav"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { site } from "@/lib/site"

import "./globals.css"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })
const geistPixel = Geist_Pixel({ variable: "--font-geist-pixel", subsets: ["latin"] })

const description =
  "Run a Minecraft world for your friends on your own PC. One click to start, one address to share, backups after every game. Free and open source, for Linux and Windows."

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Oreyard: your Minecraft world, ready when your friends are",
    template: "%s · Oreyard",
  },
  description,
  openGraph: {
    title: "Oreyard",
    description,
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Oreyard: friends round a campfire on a pixel land." }],
  },
  twitter: { card: "summary_large_image", title: "Oreyard", description, images: ["/og.png"] },
}

export const viewport: Viewport = {
  themeColor: "#070908",
  colorScheme: "dark",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`dark ${geistSans.variable} ${geistMono.variable} ${geistPixel.variable} antialiased`}>
      <body className="min-h-svh bg-background font-sans text-foreground">
        <TooltipProvider delayDuration={300}>
          <Nav />
          {children}
          <Footer />
        </TooltipProvider>
        <Toaster position="bottom-center" />
        {/* A whisper of film grain over everything, so flat colours feel like a surface. */}
        <Noise opacity={0.035} fps={12} fixed zIndex={60} />
        {/* The bottom edge of the screen softens, so the page seems to go on under it. */}
        <GradualBlur target="page" position="bottom" height="5rem" strength={1.6} layers={5} curve="bezier" zIndex={40} />
      </body>
    </html>
  )
}
