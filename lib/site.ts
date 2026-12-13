/** Everything the site links to, in one place. */
export const site = {
  name: "Oreyard",
  url: "https://oreyard.suraniharsh.com",
  github: "https://github.com/oreyard/oreyard",
  core: "https://github.com/oreyard/oreyard-core",
  issues: "https://github.com/oreyard/oreyard/issues",
  releases: "https://github.com/oreyard/oreyard/releases",
  license: "https://github.com/oreyard/oreyard/blob/main/LICENSE",
  notices: "https://github.com/oreyard/oreyard/blob/main/THIRD-PARTY-LICENSES.txt",
  playit: "https://playit.gg",
  // The Oreyard community server; lands in #welcome, never expires, no use limit (made 2026-12-14).
  discord: "https://discord.gg/vnRXtwZqG2",
} as const

/** The site's pages, as the menu shows them. */
export const nav = [
  { label: "Learn", href: "/learn" },
  { label: "Guide", href: "/guide" },
  { label: "Download", href: "/download" },
  { label: "Changelog", href: "/changelog" },
  { label: "FAQ", href: "/faq" },
] as const
