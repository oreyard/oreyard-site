import type { Metadata } from "next"
import { Suspense } from "react"

import { PagesLists } from "@/components/admin/website/lists"

export const metadata: Metadata = { title: "Website: Pages" }

// The range and filters are in the page's address, which a static page only knows in the browser.
export default function AdminWebsitePages() {
  return (
    <Suspense>
      <PagesLists />
    </Suspense>
  )
}
