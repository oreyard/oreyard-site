/**
 * Everything in the site's copy of the app is made up: the world, the friends, what they said.
 * The address is a private Wi-Fi one, and the "from anywhere" one uses the reserved .example
 * ending, so neither can lead to anyone's real server.
 */

export const WORLD = { title: "Sunny Hills", version: "26.3" }
export const LAN_ADDRESS = "192.168.1.24"
export const ANYWHERE_ADDRESS = "sunny-hills.example"
export const OWNER = "MeeraMoon_"
export const PC_MEMORY = 16

/** Places round the fire, in picture pixels from it: the first are taken first. */
export const SPOTS = [-230, -120, 120, 236, -345, 350, -460, 465]

export type Friend = {
  name: string
  here: boolean
  /** "1 h 30 min" while here; "55 min ago" when away. */
  when: string
  week: number[]
  total: string
  first: string
  admin?: boolean
}

/** In the order they stand round the fire, the same as on the hero. */
export const FRIENDS: Friend[] = [
  { name: "KabirBuilds", here: true, when: "33 min", week: [0, 1, 0.42, 1.2, 0, 0, 0.56], total: "10 h", first: "1 Dec" },
  { name: "RiyaPlays_07", here: true, when: "1 h 24 min", week: [0.3, 0.8, 0, 1.4, 0.5, 0, 1.4], total: "26 h", first: "14 Nov" },
  { name: OWNER, here: true, when: "1 h 30 min", week: [0, 0.6, 1.1, 0.4, 0, 0.9, 1.5], total: "41 h", first: "12 Nov", admin: true },
  { name: "Zara_x", here: true, when: "12 min", week: [0, 0, 0.7, 0, 0.2, 0, 0.2], total: "3 h", first: "6 Dec" },
  { name: "TaraTorch", here: false, when: "6 days ago", week: [0.9, 0, 0, 0, 0, 0, 0], total: "8 h", first: "20 Nov" },
  { name: "NeelCrafts", here: false, when: "2 days ago", week: [0, 0, 0, 0.5, 1.1, 0, 0], total: "5 h", first: "2 Dec" },
]

/** Someone who tried to join without being on the list. */
export const AT_GATE = "Noor"

export type Message =
  | { id: number; kind: "said"; who: string; text: string; time: string }
  | { id: number; kind: "event"; who: string; text: string; time: string }

export const CHAT: Message[] = [
  { id: 1, kind: "said", who: OWNER, text: "me! bring some oak", time: "20:38" },
  { id: 2, kind: "event", who: "RiyaPlays_07", text: "came", time: "20:43" },
  { id: 3, kind: "said", who: "RiyaPlays_07", text: "found diamonds near spawn!", time: "20:57" },
  { id: 4, kind: "said", who: OWNER, text: "no way", time: "20:58" },
  { id: 5, kind: "event", who: "KabirBuilds", text: "came", time: "21:34" },
  { id: 6, kind: "said", who: "KabirBuilds", text: "come to the village", time: "21:52" },
  { id: 7, kind: "event", who: "Zara_x", text: "came", time: "21:55" },
  { id: 8, kind: "said", who: "RiyaPlays_07", text: "on my way", time: "21:57" },
  { id: 9, kind: "said", who: OWNER, text: "the bridge is done, come and see", time: "21:58" },
]

/** What friends answer when you say something. */
export const REPLIES = ["nice!", "omw", "haha", "wait for me", "coming", "brb, getting food", "show me tomorrow"]

export type Backup = { id: number; day: string; time: string; why: "By you" | "When it stopped" | "Before going back"; size: number }

export const BACKUPS: Backup[] = [
  { id: 1, day: "Yesterday", time: "23:10", why: "When it stopped", size: 184 },
  { id: 2, day: "Yesterday", time: "17:05", why: "By you", size: 183 },
  { id: 3, day: "Thursday", time: "21:36", why: "When it stopped", size: 182 },
  { id: 4, day: "Tuesday", time: "20:15", why: "When it stopped", size: 180 },
  { id: 5, day: "Monday", time: "21:47", why: "When it stopped", size: 179 },
  { id: 6, day: "7 Dec", time: "21:02", why: "When it stopped", size: 176 },
  { id: 7, day: "6 Dec", time: "16:20", why: "By you", size: 178 },
]

export const CONSOLE = [
  "[21:34:02 INFO]: Starting minecraft server version 26.3",
  "[21:34:05 INFO]: Preparing level \"world\"",
  "[21:34:09 INFO]: Done (4.112s)! For help, type \"help\"",
  "[21:34:40 INFO]: KabirBuilds joined the game",
  "[21:52:11 INFO]: <KabirBuilds> come to the village",
  "[21:55:30 INFO]: Zara_x joined the game",
  "[21:57:02 INFO]: <RiyaPlays_07> on my way",
]

/** "21:58" */
export function now() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

/** A Minecraft name: 3 to 16 letters, digits or underscores. */
export function isMinecraftName(name: string) {
  return /^[A-Za-z0-9_]{3,16}$/.test(name)
}

export function short(name: string) {
  return name === OWNER ? "You" : name
}
