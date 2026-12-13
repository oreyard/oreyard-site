import { site } from "@/lib/site"

/**
 * The visit counter: Umami Cloud, reached through this site's own address (worker/index.js).
 * Only the real address counts (`domain`); set UMAMI_WEBSITE_ID="" at build time to leave the counter out.
 * Every event and its details are listed in ANALYTICS.md: keep that file and this code in step.
 */
export const analytics = {
  // Umami Cloud's "Oreyard" website (account oreyard@suraniharsh.com). Not secret: it is in every page.
  // `npm run dev` leaves it out: there is no Worker to answer /m/* there.
  websiteId:
    process.env.NODE_ENV === "production" ? (process.env.UMAMI_WEBSITE_ID ?? "3b99d545-bb99-4566-9593-2250589388d4") : "",
  script: "/m/s.js",
  host: `${site.url}/m`,
  /** Only the real site counts; a copy on localhost or a preview address never does. */
  domain: new URL(site.url).hostname,
}

type Details = Record<string, string | number | boolean>

declare global {
  interface Window {
    umami?: { track: (name: string, details?: Details) => void }
  }
}

/**
 * Counts one thing a visitor did. Never pass what someone typed, an address, or a name: only fixed
 * words from ANALYTICS.md. Each detail counts against the free plan's 100,000 a month, so keep them few.
 */
export function track(name: string, details?: Details) {
  try {
    window.umami?.track(name, details)
  } catch {
    // Counting must never break the page.
  }
}
