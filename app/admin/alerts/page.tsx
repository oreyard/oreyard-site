import { BellRing } from "lucide-react"
import type { Metadata } from "next"

import { Empty } from "@/components/admin/empty"

export const metadata: Metadata = { title: "Goals and alerts" }

export default function AdminAlerts() {
  return <Empty icon={BellRing} title="Goals and alert rules">Goals in step 5, ntfy alerts in step 6.</Empty>
}
