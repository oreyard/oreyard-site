import type { MetadataRoute } from "next"

import { articles } from "@/lib/learn"
import { history } from "@/lib/release"
import { site } from "@/lib/site"

export const dynamic = "force-static"

/** Every page search engines should know, with when it last changed. Invite pages stay out. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const built = new Date()
  const newest = (await history("oreyard/oreyard"))[0]?.date
  const page = (path: string, priority: number, lastModified: Date | string = built): MetadataRoute.Sitemap[number] => ({
    url: `${site.url}${path}`,
    lastModified,
    priority,
  })
  return [
    page("", 1),
    page("/download", 0.9),
    page("/learn", 0.8),
    ...articles().map((a) => page(`/learn/${a.slug}`, 0.8, a.updated)),
    page("/guide", 0.7),
    page("/faq", 0.7),
    page("/changelog", 0.5, newest ?? built),
    page("/privacy", 0.3),
  ]
}
