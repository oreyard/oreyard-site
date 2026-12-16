import type { MetadataRoute } from "next"

import { changed, latest } from "@/lib/changed"
import { articles } from "@/lib/learn"
import { history } from "@/lib/release"
import { site } from "@/lib/site"

export const dynamic = "force-static"

/**
 * Every page search engines should know, with when it really last changed: its own files in git,
 * a guide's `updated` date, or the newest release for pages that show it. Invite pages stay out.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const release = (await history("oreyard/oreyard"))[0]?.date
  const guides = articles()
  const page = (path: string, priority: number, lastModified?: string): MetadataRoute.Sitemap[number] => ({
    url: `${site.url}${path}`,
    ...(lastModified && { lastModified }),
    priority,
  })
  return [
    page("", 1, latest(changed("app/page.tsx", "components/site", "public/shots"), release)),
    page("/download", 0.9, latest(changed("app/download", "components/site/download.tsx", "components/site/download-button.tsx"), release)),
    page("/learn", 0.8, latest(changed("app/learn/page.tsx", "lib/learn.ts"), ...guides.map((a) => a.updated))),
    ...guides.map((a) => page(`/learn/${a.slug}`, 0.8, a.updated)),
    page("/guide", 0.7, changed("app/guide")),
    page("/faq", 0.7, changed("app/faq", "components/site/faq.tsx", "components/site/faq-accordion.tsx")),
    page("/changelog", 0.5, release),
    page("/privacy", 0.3, changed("app/privacy")),
  ]
}
