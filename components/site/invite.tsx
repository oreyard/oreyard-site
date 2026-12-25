"use client"

import { useSyncExternalStore } from "react"

import { CopyCommand } from "@/components/site/copy-command"
import { InviteHelp } from "@/components/site/invite-help"
import { InviteMods } from "@/components/site/invite-mods"

export type Invite = {
  address?: string
  world?: string
  version?: string
  /** The address with its port, for launchers that can't find the port (TLauncher). */
  port?: string
  /** Who sent it: their Minecraft name. */
  from?: string
  /** Who the world lets in: bought Minecraft accounts only, or any. */
  account?: "bought" | "any"
  /** The kind of server. Friends join Paper and Vanilla with normal Minecraft, Fabric with Fabric and the mods. */
  type?: "Paper" | "Vanilla" | "Fabric"
  /** Fabric Loader's version, and the Modrinth version ids of the mods friends need (with a shader: Iris too). */
  loader?: string
  mods?: string[]
  /** The world's shader: its Modrinth version id. */
  shader?: string
}

/**
 * The invite is in the part of the link after "#", which browsers never send to any server: the
 * address stays between the two friends. Oreyard makes these links (its Invite button), e.g.
 * /invite#address=…&world=…&version=…&type=paper&port=…&from=…&account=any
 * and from a world with mods also &loader=0.20.1&mods=<id>.<id>.<id>, with a shader &shader=<id>
 */
function read(hash: string): Invite {
  const values = new URLSearchParams(hash.replace(/^#/, ""))
  const clean = (value: string | null, longest: number) => value?.trim().slice(0, longest) || undefined
  const account = values.get("account")
  const type = values.get("type")
  return {
    address: clean(values.get("address"), 120),
    world: clean(values.get("world"), 60),
    version: clean(values.get("version"), 20),
    port: clean(values.get("port"), 130),
    from: clean(values.get("from"), 16),
    account: account === "bought" || account === "any" ? account : undefined,
    type: type === "paper" ? "Paper" : type === "vanilla" ? "Vanilla" : type === "fabric" ? "Fabric" : undefined,
    loader: /^[0-9][0-9A-Za-z.+-]{0,30}$/.test(values.get("loader") ?? "") ? values.get("loader")! : undefined,
    mods: (() => {
      // Modrinth's version ids: letters and digits. Anything else is left out.
      const ids = (values.get("mods") ?? "").split(".").filter((id) => /^[A-Za-z0-9]{8}$/.test(id))
      return ids.length ? [...new Set(ids)].slice(0, 100) : undefined
    })(),
    shader: /^[A-Za-z0-9]{8}$/.test(values.get("shader") ?? "") ? values.get("shader")! : undefined,
  }
}

/** An address on the same home network: it doesn't work from anywhere else. */
function onlyAtHome(address: string) {
  const host = address.replace(/:\d+$/, "")
  return /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.|localhost$)/.test(host)
}

function useHash() {
  return useSyncExternalStore(
    (changed) => {
      window.addEventListener("hashchange", changed)
      return () => window.removeEventListener("hashchange", changed)
    },
    () => window.location.hash,
    () => "",
  )
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-5 border-t border-white/[0.07] py-5">
      <span className="font-pixel text-[20px] leading-7 text-primary">{n}</span>
      <div className="flex-1 text-[16px] leading-7 text-foreground/80">{children}</div>
    </li>
  )
}

function Ui({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 font-medium text-foreground ring-1 ring-white/10">{children}</span>
}

export function InviteSteps() {
  const invite = read(useHash())
  const modded = invite.type === "Fabric" && (invite.mods || invite.shader)
  // A Vanilla or Paper world's shader is up to the friend: it comes after the steps.
  const shaderOnly = !modded && invite.type && invite.shader && invite.mods && invite.loader
  const first = modded ? 2 : 1
  return (
    <div className="mx-auto max-w-2xl px-5 pb-36 sm:px-8">
      {invite.world && (
        <p className="mb-8 text-[15px] text-muted-foreground">
          {invite.from ? (
            <>
              <strong className="font-semibold text-foreground">{invite.from}</strong> invited you to{" "}
            </>
          ) : (
            <>You&apos;re invited to </>
          )}
          <strong className="font-semibold text-foreground">{invite.world}</strong>
          {invite.version && <> · Minecraft {invite.version}</>}
          {invite.type && <> · {invite.type} server</>}.
        </p>
      )}
      <ol className="border-b border-white/[0.07]">
        {modded && (
          <Step n={1}>
            <InviteMods
              ids={invite.mods ?? []}
              shader={invite.shader}
              needed
              version={invite.version}
              loader={invite.loader}
              world={invite.world}
              from={invite.from}
              anyAccount={invite.account !== "bought"}
            />
          </Step>
        )}
        <Step n={first}>
          Open <strong className="text-foreground">Minecraft: Java Edition</strong>
          {modded ? (
            <>
              {" "}
              with <strong className="text-foreground">Fabric {invite.version}</strong> and the mods from step 1.
            </>
          ) : invite.version ? (
            <>
              , version <strong className="text-foreground">{invite.version}</strong>. Pick it in the launcher if it isn&apos;t
              there yet.
            </>
          ) : (
            <>, the same version as your friend&apos;s world.</>
          )}
          {invite.type === "Paper" && <> It&apos;s a Paper server, but you join with normal Minecraft: nothing else to install.</>}
          {invite.account === "any" && <> Any launcher works, TLauncher too.</>}
          {invite.account === "bought" && <> You need a bought Minecraft account: use the official launcher.</>}
        </Step>
        <Step n={first + 1}>
          Choose <Ui>Multiplayer</Ui>, then <Ui>Add Server</Ui>.
        </Step>
        <Step n={first + 2}>
          {invite.address ? (
            <>
              <span>Paste this into the server address:</span>
              <div className="mt-3 max-w-md">
                <CopyCommand command={invite.address} what="invite-address" />
              </div>
              {onlyAtHome(invite.address) && (
                <p className="mt-3 text-[14px] leading-6 text-muted-foreground">
                  This address only works on the same Wi&#8209;Fi as {invite.from ?? "your friend"}. Somewhere else? Ask them
                  to turn on From anywhere in Oreyard and send a new invite.
                </p>
              )}
            </>
          ) : (
            <>Type the address your friend sent you into the server address. One wrong letter is enough to miss.</>
          )}
        </Step>
        <Step n={first + 3}>
          Press <Ui>Done</Ui>, then <Ui>Join Server</Ui>. If it says you aren&apos;t on the list, tell{" "}
          {invite.from ?? "your friend"} your exact Minecraft name: they let you in from their app.
        </Step>
      </ol>
      {shaderOnly && (
        <section aria-labelledby="shader" className="mt-10 text-[16px] leading-7 text-foreground/80">
          <h2 id="shader" className="mb-3 text-[20px] font-semibold tracking-tight text-foreground">
            The world&apos;s shader
          </h2>
          <InviteMods
            ids={invite.mods ?? []}
            shader={invite.shader}
            needed={false}
            version={invite.version}
            loader={invite.loader}
            world={invite.world}
            from={invite.from}
            anyAccount={invite.account !== "bought"}
          />
        </section>
      )}
      <InviteHelp invite={invite} />
      <p className="mt-10 text-[14px] leading-relaxed text-muted-foreground">
        You don&apos;t need Oreyard to join, only Minecraft. Your friend hosts the world on their own PC.
      </p>
    </div>
  )
}
