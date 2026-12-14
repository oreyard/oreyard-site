import type { Metadata } from "next"
import { Suspense } from "react"

import { SourcesLists } from "@/components/admin/website/lists"

export const metadata: Metadata = { title: "Website: Sources" }

// The range and filters are in the page's address, which a static page only knows in the browser.
export default function AdminWebsiteSources() {
  return (
    <Suspense>
      <SourcesLists />
    </Suspense>
  )
}
