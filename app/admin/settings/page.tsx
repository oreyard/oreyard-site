import type { Metadata } from "next"

import { AlertCards } from "@/components/admin/alerts/settings"
import { SignedIn } from "@/components/admin/signed-in"

export const metadata: Metadata = { title: "Settings" }

export default function AdminSettings() {
  return (
    <div className="grid max-w-2xl gap-6">
      <AlertCards />
      <SignedIn />
    </div>
  )
}
