import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"

import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { site } from "@/lib/site"

import "./globals.css"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

const description =
  "Run a Minecraft world for your friends on your own PC. One click to start, one address to share, backups after every game. Free and open source, for Linux and Windows."

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: "Oreyard: your Minecraft world, ready when your friends are",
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
    <html lang="en" className={`dark ${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="min-h-svh bg-background font-sans text-foreground">
        <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
        <Toaster position="bottom-center" />
      </body>
    </html>
  )
}
