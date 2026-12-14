import type { Metadata } from "next"
import { Suspense } from "react"

import { AppPage } from "@/components/admin/app-page"

export const metadata: Metadata = { title: "App" }

export default function AdminApp() {
  // The range is in the page's address, which a static page only knows in the browser.
  return (
    <Suspense>
      <AppPage />
    </Suspense>
  )
}
