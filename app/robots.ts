import type { MetadataRoute } from "next"

import { site } from "@/lib/site"

export const dynamic = "force-static"

/**
 * Every search engine and AI assistant is welcome: being their answer to "how do I play Minecraft
 * with friends" is the point. Only invite pages stay out, since they're made for one friend, and the
 * admin panel, which is private.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot",
  "Applebot-Extended",
  "Bingbot",
  "DuckAssistBot",
  "Amazonbot",
  "meta-externalagent",
  "MistralAI-User",
  "cohere-ai",
  "YouBot",
  "CCBot",
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/invite", "/admin"] },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: ["/invite", "/admin"] },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  }
}
