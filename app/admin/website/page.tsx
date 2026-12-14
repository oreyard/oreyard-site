import type { Metadata } from "next"
import { Suspense } from "react"

import { WebsiteOverview } from "@/components/admin/website/overview"

export const metadata: Metadata = { title: "Website" }

// The range and filters are in the page's address, which a static page only knows in the browser.
export default function AdminWebsite() {
  return (
    <Suspense>
      <WebsiteOverview />
    </Suspense>
  )
}
