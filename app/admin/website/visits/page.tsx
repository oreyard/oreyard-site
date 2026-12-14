import type { Metadata } from "next"
import { Suspense } from "react"

import { WebsiteVisits } from "@/components/admin/website/visits"

export const metadata: Metadata = { title: "Website: Visitors" }

// The range and filters are in the page's address, which a static page only knows in the browser.
export default function AdminWebsiteVisits() {
  return (
    <Suspense>
      <WebsiteVisits />
    </Suspense>
  )
}
