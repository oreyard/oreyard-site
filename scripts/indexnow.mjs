// Tells Bing, Yandex, Seznam and Naver (through IndexNow) that the site's pages changed, so they
// visit sooner. Run it after the site is online at its address: `npm run indexnow`.
// It sends only the page addresses from the built sitemap (out/sitemap.xml) and the public key below.
import { readFile } from "node:fs/promises"

const HOST = "oreyard.suraniharsh.com"
const KEY = "359d3004b299c44361cb91affb035f12" // public on purpose: the same text is served at /359d3004b299c44361cb91affb035f12.txt

const sitemap = await readFile(new URL("../out/sitemap.xml", import.meta.url), "utf8")
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
const response = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
})
console.log(`IndexNow: ${response.status} for ${urlList.length} pages`)
