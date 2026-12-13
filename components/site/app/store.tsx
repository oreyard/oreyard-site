"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from "react"

import { AT_GATE, BACKUPS, WORLD, CHAT, CONSOLE, FRIENDS, OWNER, REPLIES, now, type Backup, type Friend, type Message } from "./data"
import type { ThemeId } from "./theme"

export type Tab = "home" | "friends" | "chat" | "backups" | "settings" | "console"
export type Reach = "wifi" | "approving" | "anywhere"
/** The things the "Try" row suggests; each gets a tick once done. */
export type Task = "friend" | "chat" | "backup" | "stop" | "anywhere" | "theme"

type State = {
  title: string
  theme: ThemeId
  tab: Tab
  /** On, off, or on the way between. */
  power: "on" | "starting" | "stopping" | "off"
  friends: Friend[]
  gate: string[]
  chat: Message[]
  /** What someone at the fire is saying right now. */
  bubble: { who: string; text: string; id: number } | null
  backups: Backup[]
  console: string[]
  memory: number
  reach: Reach
  selected: string
  done: Task[]
  /** Something to tell, like the app's floating messages. */
  note: { text: string; id: number } | null
  /** Which settings page is open. */
  page: "look" | "game" | "anywhere" | "server" | "theme"
}

type Action =
  | { type: "tab"; tab: Tab }
  | { type: "title"; title: string }
  | { type: "theme"; theme: ThemeId }
  | { type: "power"; power: State["power"] }
  | { type: "add"; name: string }
  | { type: "arrive"; name: string }
  | { type: "letIn"; name: string }
  | { type: "remove"; name: string }
  | { type: "admin"; name: string; admin: boolean }
  | { type: "select"; name: string }
  | { type: "say"; who: string; text: string }
  | { type: "hush" }
  | { type: "backup" }
  | { type: "restore"; id: number }
  | { type: "line"; line: string }
  | { type: "memory"; gigabytes: number }
  | { type: "reach"; reach: Reach }
  | { type: "page"; page: State["page"] }
  | { type: "note"; text: string }
  | { type: "done"; task: Task }

let ids = 1000
const next = () => ++ids

function reduce(state: State, action: Action): State {
  const tick = (task: Task): Task[] => (state.done.includes(task) ? state.done : [...state.done, task])
  switch (action.type) {
    case "tab":
      return { ...state, tab: action.tab }
    case "title":
      return { ...state, title: action.title }
    case "theme":
      return { ...state, theme: action.theme, done: tick("theme") }
    case "power": {
      const off = action.power === "off"
      return {
        ...state,
        power: action.power,
        // Everyone leaves when the world stops.
        friends: off ? state.friends.map((f) => (f.here ? { ...f, here: false, when: "just now" } : f)) : state.friends,
        bubble: off ? null : state.bubble,
        done: off ? tick("stop") : state.done,
        console: off ? [...state.console, `[${now()}:00 INFO]: Stopping the server`] : state.console,
        // Like the app: a backup after every stop that someone played in.
        backups: off
          ? [{ id: next(), day: "Today", time: now(), why: "When it stopped", size: (state.backups[0]?.size ?? 180) + 1 }, ...state.backups]
          : state.backups,
      }
    }
    case "add": {
      if (state.friends.some((f) => f.name.toLowerCase() === action.name.toLowerCase())) return state
      const friend: Friend = { name: action.name, here: false, when: "Not here yet", week: [0, 0, 0, 0, 0, 0, 0], total: "0 min", first: "Today" }
      return { ...state, friends: [...state.friends, friend], selected: action.name, done: tick("friend") }
    }
    case "letIn": {
      const friend: Friend = { name: action.name, here: false, when: "Not here yet", week: [0, 0, 0, 0, 0, 0, 0], total: "0 min", first: "Today" }
      return { ...state, gate: state.gate.filter((n) => n !== action.name), friends: [...state.friends, friend], selected: action.name, done: tick("friend") }
    }
    case "arrive": {
      if (state.power !== "on") return state
      if (action.name === OWNER) {
        return { ...state, friends: state.friends.map((f) => (f.name === OWNER ? { ...f, here: true, when: "Just came" } : f)) }
      }
      const first = state.friends.find((f) => f.name === action.name)?.first === "Today"
      return {
        ...state,
        friends: state.friends.map((f) => (f.name === action.name ? { ...f, here: true, when: "Just came" } : f)),
        chat: [...state.chat, { id: next(), kind: "event", who: action.name, text: first ? "came for the first time" : "came", time: now() }],
        console: [...state.console, `[${now()}:00 INFO]: ${action.name} joined the game`],
        note: { text: `${action.name} joined ${first ? "for the first time" : ""}`.trim(), id: next() },
      }
    }
    case "remove":
      return {
        ...state,
        friends: state.friends.filter((f) => f.name !== action.name),
        selected: state.selected === action.name ? OWNER : state.selected,
      }
    case "admin":
      return { ...state, friends: state.friends.map((f) => (f.name === action.name ? { ...f, admin: action.admin } : f)) }
    case "select":
      return { ...state, selected: action.name }
    case "say": {
      const mine = action.who === OWNER
      return {
        ...state,
        chat: [...state.chat, { id: next(), kind: "said", who: action.who, text: action.text, time: now() }],
        console: [...state.console, `[${now()}:00 INFO]: <${action.who}> ${action.text}`],
        bubble: { who: action.who, text: action.text, id: next() },
        done: mine ? tick("chat") : state.done,
      }
    }
    case "hush":
      return { ...state, bubble: null }
    case "backup": {
      const top = state.backups[0]
      const backup: Backup = { id: next(), day: "Today", time: now(), why: "By you", size: (top?.size ?? 180) + 1 }
      return { ...state, backups: [backup, ...state.backups], done: tick("backup"), note: { text: "Backed up", id: next() } }
    }
    case "restore": {
      const to = state.backups.find((b) => b.id === action.id)
      if (!to) return state
      const before: Backup = { id: next(), day: "Today", time: now(), why: "Before going back", size: state.backups[0]?.size ?? 180 }
      return { ...state, backups: [before, ...state.backups], note: { text: `Back to ${to.day.toLowerCase()} ${to.time}`, id: next() } }
    }
    case "line":
      return { ...state, console: [...state.console, action.line] }
    case "memory":
      return { ...state, memory: action.gigabytes }
    case "reach":
      return { ...state, reach: action.reach, done: action.reach === "anywhere" ? tick("anywhere") : state.done }
    case "page":
      return { ...state, page: action.page }
    case "note":
      return { ...state, note: { text: action.text, id: next() } }
    case "done":
      return { ...state, done: tick(action.task) }
  }
}

const START: State = {
  title: WORLD.title,
  theme: "emerald",
  tab: "home",
  power: "on",
  friends: FRIENDS,
  gate: [AT_GATE],
  chat: CHAT,
  bubble: null,
  backups: BACKUPS,
  console: CONSOLE,
  memory: 4,
  reach: "wifi",
  selected: "KabirBuilds",
  done: [],
  note: null,
  page: "look",
}

type Store = ReturnType<typeof useStoreValue>

function useStoreValue() {
  const [state, dispatch] = useReducer(reduce, START)
  const timers = useRef<number[]>([])
  const later = useCallback((ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms))
  }, [])
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  // A bubble over someone's head lasts a few seconds.
  useEffect(() => {
    if (!state.bubble) return
    const t = window.setTimeout(() => dispatch({ type: "hush" }), 4200)
    return () => window.clearTimeout(t)
  }, [state.bubble])

  const actions = useMemo(
    () => ({
      tab: (tab: Tab) => dispatch({ type: "tab", tab }),
      title: (title: string) => dispatch({ type: "title", title }),
      theme: (theme: ThemeId) => dispatch({ type: "theme", theme }),
      select: (name: string) => dispatch({ type: "select", name }),
      admin: (name: string, admin: boolean) => dispatch({ type: "admin", name, admin }),
      remove: (name: string) => dispatch({ type: "remove", name }),
      memory: (gigabytes: number) => dispatch({ type: "memory", gigabytes }),
      page: (page: State["page"]) => dispatch({ type: "page", page }),
      note: (text: string) => dispatch({ type: "note", text }),
      line: (line: string) => dispatch({ type: "line", line }),
      done: (task: Task) => dispatch({ type: "done", task }),
      /** Added friends come round the fire a moment later, if the world is on. */
      add(name: string) {
        dispatch({ type: "add", name })
        later(1600, () => dispatch({ type: "arrive", name }))
      },
      letIn(name: string) {
        dispatch({ type: "letIn", name })
        later(1200, () => dispatch({ type: "arrive", name }))
      },
      /** You say something; someone at the fire answers. */
      say(text: string, here: string[]) {
        dispatch({ type: "say", who: OWNER, text })
        const others = here.filter((n) => n !== OWNER)
        if (others.length === 0) return
        const who = others[Math.floor(Math.random() * others.length)]
        const reply = REPLIES[Math.floor(Math.random() * REPLIES.length)]
        later(1800 + Math.random() * 900, () => dispatch({ type: "say", who, text: reply }))
      },
      stop() {
        dispatch({ type: "power", power: "stopping" })
        later(1300, () => dispatch({ type: "power", power: "off" }))
      },
      start(back: string[]) {
        dispatch({ type: "power", power: "starting" })
        later(1800, () => {
          dispatch({ type: "power", power: "on" })
          back.forEach((name, i) => later(900 + i * 700, () => dispatch({ type: "arrive", name })))
        })
      },
      backup: () => dispatch({ type: "backup" }),
      restore: (id: number) => dispatch({ type: "restore", id }),
      anywhere() {
        dispatch({ type: "reach", reach: "approving" })
        later(2600, () => dispatch({ type: "reach", reach: "anywhere" }))
      },
      wifiOnly: () => dispatch({ type: "reach", reach: "wifi" }),
    }),
    [later],
  )
  return { state, ...actions }
}

const Context = createContext<Store | null>(null)

/** Holds the copy of the app, so the window and the "Try" row below it share one world. */
export function AppStore({ children }: { children: React.ReactNode }) {
  const store = useStoreValue()
  return <Context.Provider value={store}>{children}</Context.Provider>
}

export function useApp() {
  const store = useContext(Context)
  if (!store) throw new Error("useApp needs <AppStore>")
  return store
}
