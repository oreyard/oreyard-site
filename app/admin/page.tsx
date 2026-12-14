import type { Metadata } from "next"

import { HomePage } from "@/components/admin/home"

export const metadata: Metadata = { title: { absolute: "Home · Oreyard Admin" } }

export default function AdminHome() {
  return <HomePage />
}
