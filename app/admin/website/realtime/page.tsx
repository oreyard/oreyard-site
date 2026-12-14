import type { Metadata } from "next"
import { Suspense } from "react"

import { WebsiteRealtime } from "@/components/admin/website/realtime"

export const metadata: Metadata = { title: "Website: Realtime" }

// The range and filters are in the page's address, which a static page only knows in the browser.
export default function AdminWebsiteRealtime() {
  return (
    <Suspense>
      <WebsiteRealtime />
    </Suspense>
  )
}
