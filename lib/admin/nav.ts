import { BellRing, Globe, House, Pickaxe, Settings2, type LucideIcon } from "lucide-react"

/** `range`: the page shows numbers over time, so the header has the date picker. */
export type Page = { href: string; title: string; icon: LucideIcon; range?: boolean }

/** The sidebar, top to bottom. Settings sits apart, at the bottom. */
export const NAV: { group?: string; pages: Page[] }[] = [
  { pages: [{ href: "/admin", title: "Home", icon: House, range: true }] },
  {
    group: "Numbers",
    pages: [
      { href: "/admin/app", title: "App", icon: Pickaxe, range: true },
      { href: "/admin/website", title: "Website", icon: Globe, range: true },
    ],
  },
  { group: "Alerts", pages: [{ href: "/admin/alerts", title: "Goals and alerts", icon: BellRing }] },
]

export const SETTINGS: Page = { href: "/admin/settings", title: "Settings", icon: Settings2 }

/** Where Cloudflare Access signs you out (it then asks for a new code next time). */
export const SIGN_OUT = "/cdn-cgi/access/logout"

const ALL = [...NAV.flatMap((section) => section.pages), SETTINGS]

/** The page an address belongs to (a trailing slash doesn't matter). */
export function pageAt(path: string | null): Page {
  const clean = (path ?? "/admin").replace(/\/+$/, "") || "/admin"
  return ALL.find((page) => page.href === clean) ?? ALL[0]
}
