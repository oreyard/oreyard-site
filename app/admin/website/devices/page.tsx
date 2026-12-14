import type { Metadata } from "next"
import { Suspense } from "react"

import { DevicesLists } from "@/components/admin/website/lists"

export const metadata: Metadata = { title: "Website: Devices" }

// The range and filters are in the page's address, which a static page only knows in the browser.
export default function AdminWebsiteDevices() {
  return (
    <Suspense>
      <DevicesLists />
    </Suspense>
  )
}
