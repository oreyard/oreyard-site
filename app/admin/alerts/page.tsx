import type { Metadata } from "next"

import { GoalsPage } from "@/components/admin/goals"

export const metadata: Metadata = { title: "Goals and alerts" }

export default function AdminAlerts() {
  return <GoalsPage />
}
