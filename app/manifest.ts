import type { MetadataRoute } from "next"

import { HOME_DESCRIPTION } from "@/lib/seo"

export const dynamic = "force-static"

/** Lets phones and browsers show Oreyard's site with its own name, colour and icon. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Oreyard: free Minecraft server for friends",
    short_name: "Oreyard",
    description: HOME_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: "#070908",
    theme_color: "#070908",
    categories: ["games", "utilities"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }
}
