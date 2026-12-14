import type { Metadata } from "next"
import { Suspense } from "react"

import { WebsiteFunnels } from "@/components/admin/website/funnels"

export const metadata: Metadata = { title: "Website: Funnels" }

// The range and filters are in the page's address, which a static page only knows in the browser.
export default function AdminWebsiteFunnels() {
  return (
    <Suspense>
      <WebsiteFunnels />
    </Suspense>
  )
}
