/**
 * Everything search engines and AI assistants read about a page: its title and description,
 * the one address it should be known by (canonical), the picture shown when it's shared, and
 * structured data (JSON-LD) that says plainly what Oreyard is.
 */

import type { Metadata } from "next"

import type { Release } from "./release"
import { site } from "./site"

/** One sentence that says what Oreyard is. Used everywhere a summary is needed. */
export const SUMMARY =
  "Oreyard is a free, open-source app for Windows, Mac and Linux that runs a Minecraft Java Edition server on your own PC, so you and your friends can play together. One click starts it, one address lets friends in from anywhere without port forwarding, and every game is backed up."

/** The home page's description: the words people search for, in a sentence people want to click. */
export const HOME_DESCRIPTION =
  "Host a free Minecraft Java server on your own PC. Friends join from anywhere with one address: no port forwarding, no queue, no ads. Backups after every game."

type Page = {
  /** The title before "· Oreyard", or the whole title when `absolute`. */
  title: string
  absolute?: boolean
  description: string
  /** The page's path, like "/download" ("" for the home page). */
  path: string
  /** The share picture's name: /og/<image>.png. */
  image?: string
  imageAlt?: string
  type?: "website" | "article"
  published?: string
  modified?: string
  keywords?: string[]
  noindex?: boolean
  /** A page's language when it isn't English. */
  lang?: string
}

export function url(path: string) {
  return `${site.url}${path}`
}

export function pageMeta(page: Page): Metadata {
  const image = `/og/${page.image ?? "home"}.png`
  const fullTitle = page.absolute ? page.title : `${page.title} · Oreyard`
  return {
    title: page.absolute ? { absolute: page.title } : page.title,
    description: page.description,
    keywords: page.keywords,
    alternates: { canonical: page.path || "/" },
    robots: page.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: page.type ?? "website",
      url: page.path || "/",
      siteName: "Oreyard",
      title: fullTitle,
      description: page.description,
      locale: page.lang === "hi" ? "hi_IN" : "en_US",
      images: [{ url: image, width: 1200, height: 630, alt: page.imageAlt ?? fullTitle }],
      ...(page.type === "article" ? { publishedTime: page.published, modifiedTime: page.modified ?? page.published } : {}),
    },
    twitter: { card: "summary_large_image", title: fullTitle, description: page.description, images: [image] },
  }
}

/* ---------- Structured data (schema.org) ---------- */

const ORG = `${site.url}/#organization`
const WEBSITE = `${site.url}/#website`
const APP = `${site.url}/#app`

export function organization() {
  return {
    "@type": "Organization",
    "@id": ORG,
    name: "Oreyard",
    url: site.url,
    logo: { "@type": "ImageObject", url: url("/icon-512.png"), width: 512, height: 512 },
    sameAs: [site.github, site.core, site.discord],
  }
}

export function website() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE,
    url: site.url,
    name: "Oreyard",
    description: SUMMARY,
    inLanguage: "en",
    publisher: { "@id": ORG },
  }
}

/** Oreyard itself, as a piece of software anyone can download for free. */
export function software(app: Release) {
  const download = app.assets.map((asset) => asset.url)
  return {
    "@type": "SoftwareApplication",
    "@id": APP,
    name: "Oreyard",
    description: SUMMARY,
    url: site.url,
    applicationCategory: "GameApplication",
    applicationSubCategory: "Minecraft server",
    operatingSystem: "Windows 11, macOS 11 or newer, Linux",
    ...(app.version ? { softwareVersion: app.version, datePublished: app.date } : {}),
    downloadUrl: download.length ? download : url("/download"),
    installUrl: url("/download"),
    releaseNotes: url("/changelog"),
    license: "https://www.gnu.org/licenses/gpl-3.0.html",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    image: url("/og/home.png"),
    screenshot: url("/shots/friends.webp"),
    softwareRequirements: "Players need Minecraft: Java Edition. Oreyard downloads Java by itself.",
    featureList: [
      "Runs a Minecraft Java Edition server (Paper, Vanilla or Fabric) on your own PC",
      "Mods, plugins, data packs, a resource pack and shaders from Modrinth, in a few clicks",
      "Friends join from anywhere through a free playit.gg address, without port forwarding",
      "A friends list: only people you add can join",
      "Friends without a bought Minecraft can join worlds made for them",
      "Bring a single-player world, a folder or a zip",
      "Automatic backups after every game, and one-click restore",
      "Chat with players and a server console inside the app",
    ],
    author: { "@id": ORG },
    publisher: { "@id": ORG },
    codeRepository: site.github,
  }
}

export function faqPage(questions: { question: string; answer: string }[]) {
  return {
    "@type": "FAQPage",
    mainEntity: questions
      .filter((q) => q.answer)
      .map((q) => ({ "@type": "Question", name: q.question, acceptedAnswer: { "@type": "Answer", text: q.answer } })),
  }
}

export function breadcrumbs(items: [name: string, path: string][]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [["Oreyard", ""] as [string, string], ...items].map(([name, path], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: url(path || "/"),
    })),
  }
}

export function article(a: { title: string; description: string; path: string; image: string; published: string; modified: string; lang?: string }) {
  return {
    "@type": "Article",
    headline: a.title,
    description: a.description,
    url: url(a.path),
    mainEntityOfPage: url(a.path),
    image: url(`/og/${a.image}.png`),
    datePublished: a.published,
    dateModified: a.modified,
    inLanguage: a.lang ?? "en",
    author: { "@id": ORG },
    publisher: { "@id": ORG },
    about: { "@id": APP },
  }
}

/** A page's structured data, as one graph. */
export function graph(...nodes: object[]) {
  return { "@context": "https://schema.org", "@graph": nodes }
}
