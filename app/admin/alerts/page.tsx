import type { Metadata } from "next"

import { AlertsSection } from "@/components/admin/alerts/alerts"
import { GoalsPage } from "@/components/admin/goals"

export const metadata: Metadata = { title: "Goals and alerts" }

export default function AdminAlerts() {
  return (
    <div className="flex flex-col gap-10">
      <GoalsPage />
      <AlertsSection />
    </div>
  )
}
