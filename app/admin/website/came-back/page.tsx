import type { Metadata } from "next"
import { Suspense } from "react"

import { WebsiteCameBack } from "@/components/admin/website/came-back"

export const metadata: Metadata = { title: "Website: Came back" }

// The range and filters are in the page's address, which a static page only knows in the browser.
export default function AdminWebsiteCameback() {
  return (
    <Suspense>
      <WebsiteCameBack />
    </Suspense>
  )
}
