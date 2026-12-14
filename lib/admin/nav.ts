import { BellRing, Globe, House, Pickaxe, Settings2, type LucideIcon } from "lucide-react"

/**
 * `range`: the page shows numbers over time, so the header has the date picker. `"days"`: its
 * numbers come in whole days (the app's), so the picker has no "Last 24 hours". `filters`: the
 * header has the Filter button (the website's pages). `pages`: the pages under it in the sidebar.
 */
export type Page = { href: string; title: string; icon: LucideIcon; range?: true | "days"; filters?: true; pages?: Page[]; parent?: string }

/** The website's own pages, under Website in the sidebar. */
const sub = (href: string, title: string, more: Partial<Page> = { range: true, filters: true }): Page => ({
  href: `/admin/website${href}`,
  title,
  icon: Globe,
  parent: "Website",
  ...more,
})
const WEBSITE: Page[] = [
  sub("/realtime", "Realtime", {}),
  sub("/events", "Events"),
  sub("/visits", "Visitors"),
  sub("/pages", "Pages"),
  sub("/sources", "Sources"),
  sub("/places", "Places"),
  sub("/devices", "Devices"),
  sub("/funnels", "Funnels"),
  sub("/came-back", "Came back"),
]

/** The sidebar, top to bottom. Settings sits apart, at the bottom. */
export const NAV: { group?: string; pages: Page[] }[] = [
  { pages: [{ href: "/admin", title: "Home", icon: House }] },
  {
    group: "Numbers",
    pages: [
      { href: "/admin/app", title: "App", icon: Pickaxe, range: "days" },
      { href: "/admin/website", title: "Website", icon: Globe, range: true, filters: true, pages: WEBSITE },
    ],
  },
  { group: "Alerts", pages: [{ href: "/admin/alerts", title: "Goals and alerts", icon: BellRing }] },
]

export const SETTINGS: Page = { href: "/admin/settings", title: "Settings", icon: Settings2 }

/** Where Cloudflare Access signs you out (it then asks for a new code next time). */
export const SIGN_OUT = "/cdn-cgi/access/logout"

const ALL = [...NAV.flatMap((section) => section.pages.flatMap((page) => [page, ...(page.pages ?? [])])), SETTINGS]

/** The page an address belongs to (a trailing slash doesn't matter). */
export function pageAt(path: string | null): Page {
  const clean = (path ?? "/admin").replace(/\/+$/, "") || "/admin"
  return ALL.find((page) => page.href === clean) ?? ALL[0]
}

/** Whether `page` is `section` or one of the pages under it. */
export const isIn = (page: Page, section: Page) => page === section || (section.pages ?? []).includes(page)
