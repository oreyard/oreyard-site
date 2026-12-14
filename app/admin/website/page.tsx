import { Globe } from "lucide-react"
import type { Metadata } from "next"

import { Empty } from "@/components/admin/empty"

export const metadata: Metadata = { title: "Website" }

export default function AdminWebsite() {
  return <Empty icon={Globe} title="The website's visits">The site starts keeping its own copy in step 3; the pages come in step 4.</Empty>
}
