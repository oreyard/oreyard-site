import type { Metadata } from "next"
import { Suspense } from "react"

import { WebsiteEvents } from "@/components/admin/website/events"

export const metadata: Metadata = { title: "Website: Events" }

// The range and filters are in the page's address, which a static page only knows in the browser.
export default function AdminWebsiteEvents() {
  return (
    <Suspense>
      <WebsiteEvents />
    </Suspense>
  )
}
