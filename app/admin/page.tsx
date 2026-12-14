import { Target } from "lucide-react"
import type { Metadata } from "next"

import { Empty } from "@/components/admin/empty"

export const metadata: Metadata = { title: { absolute: "Home · Oreyard Admin" } }

export default function AdminHome() {
  return <Empty icon={Target} title="Goals and what's happening now">Comes with the app&apos;s numbers (step 2) and goals (step 5).</Empty>
}
