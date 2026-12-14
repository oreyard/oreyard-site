"use client"

import { usePathname } from "next/navigation"

/** Parts of the public site (menu, footer, film grain, counters) that the admin panel leaves out. */
export function SiteOnly({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  return path === "/admin" || path?.startsWith("/admin/") ? null : children
}
