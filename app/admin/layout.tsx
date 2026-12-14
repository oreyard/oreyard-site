import type { Metadata } from "next"

import { AdminShell } from "@/components/admin/shell"

// Only for people Cloudflare Access lets in (see worker/access.js). Search engines are told to stay away,
// and Umami never counts it (app/layout.tsx, worker/index.js).
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Oreyard Admin" },
  robots: { index: false, follow: false, nocache: true },
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>
}
