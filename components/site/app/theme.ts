/**
 * The app's five themes, with the colours from oreyard-ui's theme.rs, and the sky at the top of
 * each theme's land (so the window's edges melt into it).
 */
export type ThemeId = "emerald" | "diamond" | "amethyst" | "copper" | "quartz"

export type Theme = {
  id: ThemeId
  name: string
  light: boolean
  background: string
  rail: string
  card: string
  popover: string
  foreground: string
  muted: string
  primary: string
  onPrimary: string
  sky: { day: string; night: string }
}

export const THEMES: Theme[] = [
  { id: "emerald", name: "Emerald", light: false, background: "#0e1110", rail: "#090c0b", card: "#151918", popover: "#1b201e", foreground: "#f2f5f2", muted: "#a2aca6", primary: "#5fc655", onPrimary: "#08190a", sky: { day: "#0b1a22", night: "#070c14" } },
  { id: "diamond", name: "Diamond", light: false, background: "#0d1116", rail: "#080b10", card: "#141a21", popover: "#1a222b", foreground: "#f1f5f9", muted: "#9fabb9", primary: "#58c7ea", onPrimary: "#04202b", sky: { day: "#0b1430", night: "#070b13" } },
  { id: "amethyst", name: "Amethyst", light: false, background: "#110f16", rail: "#0b0910", card: "#191620", popover: "#211d2a", foreground: "#f5f2f9", muted: "#aca5b8", primary: "#b794f6", onPrimary: "#1a0b36", sky: { day: "#150f2e", night: "#0b0a13" } },
  { id: "copper", name: "Copper", light: false, background: "#131010", rail: "#0c0a0a", card: "#1b1716", popover: "#231e1c", foreground: "#f8f4f1", muted: "#b3a8a1", primary: "#f08a4b", onPrimary: "#2a1002", sky: { day: "#1f1426", night: "#0e0a0f" } },
  { id: "quartz", name: "Quartz", light: true, background: "#f6f7f4", rail: "#e9ece7", card: "#ffffff", popover: "#ffffff", foreground: "#141a16", muted: "#5a655e", primary: "#2b7d2a", onPrimary: "#ffffff", sky: { day: "#8fc9f0", night: "#93a8d6" } },
]

export function theme(id: ThemeId) {
  return THEMES.find((t) => t.id === id)!
}

/** The theme as CSS variables, for everything inside the window. */
export function themeVars(t: Theme): React.CSSProperties {
  const line = t.light ? "rgb(20 26 22 / 0.1)" : "rgb(255 255 255 / 0.07)"
  return {
    ["--ap-bg" as string]: t.background,
    ["--ap-rail" as string]: t.rail,
    ["--ap-card" as string]: t.card,
    ["--ap-pop" as string]: t.popover,
    ["--ap-fg" as string]: t.foreground,
    ["--ap-muted" as string]: t.muted,
    ["--ap-primary" as string]: t.primary,
    ["--ap-on-primary" as string]: t.onPrimary,
    ["--ap-line" as string]: line,
    ["--ap-hover" as string]: t.light ? "rgb(20 26 22 / 0.06)" : "rgb(255 255 255 / 0.06)",
    ["--ap-glass" as string]: t.light ? "rgb(255 255 255 / 0.82)" : "rgb(10 14 13 / 0.72)",
    ["--ap-tag" as string]: t.light ? "rgb(255 255 255 / 0.9)" : "rgb(8 14 14 / 0.86)",
    // shadcn's own colours, pointed at the app's, so its components wear the app's theme here.
    ["--background" as string]: t.background,
    ["--foreground" as string]: t.foreground,
    ["--card" as string]: t.card,
    ["--card-foreground" as string]: t.foreground,
    ["--popover" as string]: t.popover,
    ["--popover-foreground" as string]: t.foreground,
    ["--primary" as string]: t.primary,
    ["--primary-foreground" as string]: t.onPrimary,
    ["--secondary" as string]: t.popover,
    ["--secondary-foreground" as string]: t.foreground,
    ["--muted" as string]: t.light ? "rgb(20 26 22 / 0.06)" : "rgb(255 255 255 / 0.07)",
    ["--muted-foreground" as string]: t.muted,
    ["--accent" as string]: t.light ? "rgb(20 26 22 / 0.06)" : "rgb(255 255 255 / 0.07)",
    ["--accent-foreground" as string]: t.foreground,
    ["--border" as string]: line,
    ["--input" as string]: t.light ? "rgb(20 26 22 / 0.14)" : "rgb(255 255 255 / 0.1)",
    ["--ring" as string]: t.primary,
    colorScheme: t.light ? "light" : "dark",
  }
}
