import { Pickaxe } from "lucide-react"
import type { Metadata } from "next"

import { Empty } from "@/components/admin/empty"

export const metadata: Metadata = { title: "App" }

export default function AdminApp() {
  return <Empty icon={Pickaxe} title="The app's numbers">Users, live worlds, places, features and downloads: step 2.</Empty>
}
