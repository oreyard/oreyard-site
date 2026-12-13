import { site } from "@/lib/site"

/**
 * The visit counter: Umami Cloud, reached through this site's own address (worker/index.js).
 * Until a website ID is set nothing is loaded, so local builds and tests never count.
 * Every event and its details are listed in ANALYTICS.md: keep that file and this code in step.
 */
export const analytics = {
  websiteId: process.env.UMAMI_WEBSITE_ID ?? "",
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
