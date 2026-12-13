/** Everything the page links to, in one place. */
export const site = {
  name: "Oreyard",
  url: "https://oreyard.com",
  github: "https://github.com/oreyard/oreyard",
  core: "https://github.com/oreyard/oreyard-core",
  issues: "https://github.com/oreyard/oreyard/issues",
  releases: "https://github.com/oreyard/oreyard/releases",
  license: "https://github.com/oreyard/oreyard/blob/main/LICENSE",
  notices: "https://github.com/oreyard/oreyard/blob/main/THIRD-PARTY-LICENSES.txt",
  playit: "https://playit.gg",
} as const

export const nav = [
  { label: "How it works", href: "#how" },
  { label: "Features", href: "#features" },
  { label: "Download", href: "#download" },
  { label: "FAQ", href: "#faq" },
] as const
