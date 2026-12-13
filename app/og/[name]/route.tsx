import { readFileSync } from "node:fs"
import path from "node:path"

import { ImageResponse } from "next/og"

import { articles } from "@/lib/learn"

/**
 * The picture shown when a page is shared or listed (1200×630): the page's title over the land,
 * with friends round the fire. Made once when the site is built, as /og/<name>.png.
 */

export const dynamic = "force-static"
export const dynamicParams = false

const PAGES: Record<string, [eyebrow: string, title: string]> = {
  home: ["FREE · WINDOWS & LINUX", "A free Minecraft server for your friends, on your own PC."],
  download: ["DOWNLOAD", "Get Oreyard for Windows and Linux. Free."],
  guide: ["GUIDE", "Set up a Minecraft server for your friends."],
  faq: ["QUESTIONS", "Hosting Minecraft for friends, answered."],
  changelog: ["CHANGELOG", "What's new in each version of Oreyard."],
  privacy: ["PRIVACY", "Never your name, your chat or your address."],
  invite: ["YOU'RE INVITED", "Come round the fire. Joining takes a minute."],
  learn: ["LEARN", "Everything about Minecraft servers, in plain words."],
}

function pages() {
  const all = { ...PAGES }
  for (const a of articles()) all[`learn-${a.slug}`] = [a.lang === "hi" ? "सीखें" : "LEARN", a.title]
  return all
}

export function generateStaticParams() {
  return Object.keys(pages()).map((name) => ({ name: `${name}.png` }))
}

const asset = (file: string) => readFileSync(path.join(process.cwd(), "assets", file))

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const name = (await params).name.replace(/\.png$/, "")
  const [eyebrow, title] = pages()[name] ?? PAGES.home
  const land = `data:image/png;base64,${asset("og-land.png").toString("base64")}`
  const logo = `data:image/svg+xml;base64,${readFileSync(path.join(process.cwd(), "public/logo.svg")).toString("base64")}`
  const size = title.length > 60 ? 52 : title.length > 40 ? 60 : 68

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#0b1a22", fontFamily: "Geist, Noto Sans Devanagari" }}>
        <img src={land} width={1200} height={630} alt="" style={{ position: "absolute", inset: 0 }} />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(180deg, rgba(7,9,8,0.92) 0%, rgba(7,9,8,0.7) 42%, rgba(7,9,8,0) 70%)",
          }}
        />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", padding: "64px 72px", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <img src={logo} width={44} height={44} alt="" />
            <span style={{ fontSize: 30, color: "#f2f5f2", letterSpacing: -0.5 }}>Oreyard</span>
            <span style={{ marginLeft: 18, fontSize: 18, color: "#8be35c", letterSpacing: 3 }}>{eyebrow}</span>
          </div>
          <div style={{ marginTop: 44, fontSize: size, lineHeight: 1.08, color: "#f2f5f2", letterSpacing: -2, maxWidth: 1000 }}>{title}</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Geist", data: readFileSync(path.join(process.cwd(), "node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf")), weight: 400, style: "normal" },
        { name: "Noto Sans Devanagari", data: asset("NotoSansDevanagari-Medium.ttf"), weight: 500, style: "normal" },
      ],
    },
  )
}
