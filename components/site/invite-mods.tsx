"use client"

import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { track } from "@/lib/analytics"
import { zip, type ZipFile } from "@/lib/zip"

const MODRINTH = "https://api.modrinth.com/v2"

/** One mod (or the shader), as Modrinth describes the version the world uses. */
type Mod = {
  title: string
  icon?: string
  file: { url: string; name: string; size: number; sha1: string; sha512: string }
  client: string
  server: string
  /** The world's shader: it goes in `shaderpacks/`, not `mods/`. */
  shader: boolean
}

/** Iris's settings with the shader turned on, as Oreyard's own pack has them. */
function irisSettings(shader: string) {
  return `enableShaders=true\nshaderPack=${shader}\n`
}

type Got = { state: "loading" } | { state: "failed" } | { state: "ready"; mods: Mod[] }

/** What Modrinth says about the world's mods (and `shader`, a version id among `ids`): names, pictures and files. */
async function lookUp(ids: string[], shader?: string): Promise<Mod[]> {
  const get = async (path: string) => {
    const answer = await fetch(`${MODRINTH}${path}`)
    if (!answer.ok) throw new Error(`Modrinth answered ${answer.status}`)
    return answer.json()
  }
  const versions: Array<{
    id: string
    project_id: string
    files: Array<{ url: string; filename: string; size: number; primary: boolean; hashes: { sha1: string; sha512: string } }>
  }> = await get(`/versions?ids=${encodeURIComponent(JSON.stringify(ids))}`)
  const projectIds = [...new Set(versions.map((version) => version.project_id))]
  const projects: Array<{ id: string; title: string; icon_url?: string; client_side: string; server_side: string }> =
    await get(`/projects?ids=${encodeURIComponent(JSON.stringify(projectIds))}`)
  const byId = new Map(projects.map((project) => [project.id, project]))
  // In the order the invite lists them.
  const order = new Map(ids.map((id, index) => [id, index]))
  return versions
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
    .flatMap((version) => {
      const file = version.files.find((each) => each.primary) ?? version.files[0]
      const project = byId.get(version.project_id)
      // Only Modrinth's own files, with plain names.
      if (!file || !project || !file.url.startsWith("https://cdn.modrinth.com/") || /[\\/]/.test(file.filename)) return []
      return [
        {
          title: project.title,
          icon: project.icon_url || undefined,
          file: { url: file.url, name: file.filename, size: file.size, ...file.hashes },
          client: project.client_side,
          server: project.server_side,
          shader: version.id === shader,
        },
      ]
    })
}

async function sha512(data: Uint8Array) {
  const digest = await crypto.subtle.digest("SHA-512", data as BufferSource)
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("")
}

/** Gives the browser a file to save. */
function save(blob: Blob, name: string) {
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}

/** A world's name as a file name. */
function fileName(world: string | undefined) {
  return (world ?? "Minecraft world").replace(/[\\/:*?"<>|]+/g, " ").trim() || "Minecraft world"
}

function Ui({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 font-medium text-foreground ring-1 ring-white/10">{children}</span>
}

/**
 * "This world has mods": the mods the friend needs (and the world's shader, turned on), as one .zip for TLauncher and
 * other launchers, or as a modpack for the Modrinth App and Prism Launcher. Both are made right here in the browser,
 * from Modrinth: nothing is kept by this site, and every file is checked against Modrinth's checksum before it goes in.
 *
 * `needed`: false for a world without mods whose shader is up to the friend (Vanilla, Paper): `ids` are then Iris and
 * what it needs.
 */
export function InviteMods({
  ids,
  shader,
  needed,
  version,
  loader,
  world,
  from,
  anyAccount,
}: {
  ids: string[]
  shader?: string
  needed: boolean
  version?: string
  loader?: string
  world?: string
  from?: string
  anyAccount: boolean
}) {
  const [got, setGot] = useState<Got>({ state: "loading" })
  const [tries, setTries] = useState(0)
  const [making, setMaking] = useState<{ kind: "zip" | "mrpack"; done: number } | null>(null)
  const [trouble, setTrouble] = useState<string | null>(null)

  // The ids as one value: a new list from the page each time it's drawn mustn't ask again.
  const key = [...ids, ...(shader ? [shader] : [])].join(".")
  useEffect(() => {
    let current = true
    lookUp(key.split("."), shader).then(
      (mods) => current && setGot({ state: "ready", mods }),
      () => current && setGot({ state: "failed" }),
    )
    return () => {
      current = false
    }
  }, [key, shader, tries])

  if (got.state === "failed") {
    return (
      <div className="text-foreground/80">
        Couldn&apos;t reach Modrinth, where the mods come from.{" "}
        <Button variant="outline" size="sm" className="ml-1" onClick={() => (setGot({ state: "loading" }), setTries(tries + 1))}>
          Try again
        </Button>
      </div>
    )
  }
  const mods = got.state === "ready" ? got.mods : []
  const theShader = mods.find((mod) => mod.shader)
  const text = (words: string) => new TextEncoder().encode(words)
  const fabric = version ? `Fabric ${version}` : "Fabric"

  const download = async (kind: "zip" | "mrpack") => {
    if (making || !mods.length) return
    track("invite-mods", { kind })
    setTrouble(null)
    try {
      let blob: Blob
      if (kind === "zip") {
        const files: ZipFile[] = []
        setMaking({ kind, done: 0 })
        for (const mod of mods) {
          const answer = await fetch(mod.file.url)
          if (!answer.ok) throw new Error(`${mod.title} didn't download`)
          const data = new Uint8Array(await answer.arrayBuffer())
          if ((await sha512(data)) !== mod.file.sha512.toLowerCase()) throw new Error(`${mod.title} came down wrong`)
          files.push({ path: `${mod.shader ? "shaderpacks" : "mods"}/${mod.file.name}`, data })
          setMaking({ kind, done: files.length })
        }
        if (theShader) files.push({ path: "config/iris.properties", data: text(irisSettings(theShader.file.name)) })
        blob = zip(files)
      } else {
        setMaking({ kind, done: 0 })
        const index = {
          formatVersion: 1,
          game: "minecraft",
          versionId: new Date().toISOString().slice(0, 10).replaceAll("-", "."),
          name: fileName(world),
          files: mods.map((mod) => ({
            path: `${mod.shader ? "shaderpacks" : "mods"}/${mod.file.name}`,
            hashes: { sha1: mod.file.sha1, sha512: mod.file.sha512 },
            env: {
              client: "required",
              server: mod.shader || !needed || mod.server === "unsupported" ? "unsupported" : "optional",
            },
            downloads: [mod.file.url],
            fileSize: mod.file.size,
          })),
          dependencies: { minecraft: version, ...(loader ? { "fabric-loader": loader } : {}) },
        }
        blob = zip([
          { path: "modrinth.index.json", data: text(JSON.stringify(index, null, 2)) },
          ...(theShader
            ? [{ path: "overrides/config/iris.properties", data: text(irisSettings(theShader.file.name)) }]
            : []),
        ])
      }
      const what = needed ? "mods" : "shader"
      save(blob, kind === "zip" ? `${fileName(world)} ${what}.zip` : `${fileName(world)}.mrpack`)
    } catch (error) {
      setTrouble(error instanceof Error ? error.message : "Something went wrong")
    } finally {
      setMaking(null)
    }
  }

  const names = mods.filter((mod) => !mod.shader).map((mod) => mod.title)
  const shown = names.slice(0, 5).join(", ") + (names.length > 5 ? ` and ${names.length - 5} more` : "")
  const zipLabel =
    making?.kind === "zip"
      ? `Downloading ${making.done} of ${mods.length}…`
      : `Download the ${needed ? "mods" : "shader"} (.zip)`
  const zipWay = (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
      <p className="font-medium text-foreground">TLauncher, or another launcher</p>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[15px] leading-6 text-foreground/80">
        <li>
          Pick <Ui>{fabric}</Ui> in the launcher&apos;s version list and press Play once, then close Minecraft.
        </li>
        <li>Open the game folder (in TLauncher, the folder button) and unzip this file there.</li>
      </ol>
      <Button className="mt-4" disabled={!mods.length || !!making} onClick={() => download("zip")}>
        {zipLabel}
      </Button>
    </div>
  )
  const packWay = (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
      <p className="font-medium text-foreground">Modrinth App or Prism Launcher</p>
      <p className="mt-2 text-[15px] leading-6 text-foreground/80">
        Open this modpack with it: it brings {fabric} and the {needed ? "mods" : "shader"}. These need a bought Minecraft
        account.
      </p>
      <Button
        className="mt-4"
        variant={anyAccount ? "outline" : "default"}
        disabled={!mods.length || !!making}
        onClick={() => download("mrpack")}
      >
        Download the modpack (.mrpack)
      </Button>
    </div>
  )
  const turnOff = (
    <>
      {" "}
      Too slow? Press <Ui>K</Ui> in the game to turn it off.
    </>
  )
  return (
    <div>
      {needed ? (
        <p>
          This world has mods, so you need them too
          {got.state === "ready" && names.length > 0 ? (
            <>
              : <strong className="text-foreground">{shown}</strong>.
            </>
          ) : (
            <>.</>
          )}
          {theShader && (
            <>
              {" "}
              With the shader <strong className="text-foreground">{theShader.title}</strong>, turned on.
              {turnOff}
            </>
          )}
        </p>
      ) : (
        <p>
          {from ?? "Your friend"} plays it with the shader{" "}
          {theShader ? <strong className="text-foreground">{theShader.title}</strong> : <>they picked</>}: light, shadows and
          water that look like that for you too. You can join without it.{theShader && turnOff}
        </p>
      )}
      {mods.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5" aria-hidden>
          {mods.slice(0, 12).map((mod) =>
            mod.icon ? (
              <img key={mod.file.url} src={mod.icon} alt="" width={28} height={28} className="size-7 rounded-md bg-white/5" />
            ) : (
              <span key={mod.file.url} className="size-7 rounded-md bg-white/5" />
            ),
          )}
        </div>
      )}
      <div className="mt-5 grid gap-3">
        {anyAccount ? (
          <>
            {zipWay}
            {packWay}
          </>
        ) : (
          <>
            {packWay}
            {zipWay}
          </>
        )}
      </div>
      {trouble && <p className="mt-3 text-[14px] text-destructive">{trouble}. Try again in a moment.</p>}
    </div>
  )
}
