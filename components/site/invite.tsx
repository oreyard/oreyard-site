"use client"

import { useSyncExternalStore } from "react"

import { CopyCommand } from "@/components/site/copy-command"

type Invite = { address?: string; world?: string; version?: string }

/**
 * The invite is in the part of the link after "#", which browsers never send to any server: the
 * address stays between the two friends. For example: /invite#address=…&world=…&version=…
 */
function read(hash: string): Invite {
  const values = new URLSearchParams(hash.replace(/^#/, ""))
  const clean = (value: string | null, longest: number) => value?.trim().slice(0, longest) || undefined
  return {
    address: clean(values.get("address"), 120),
    world: clean(values.get("world"), 60),
    version: clean(values.get("version"), 20),
  }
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
  return (
    <div className="mx-auto max-w-2xl px-5 pb-36 sm:px-8">
      {invite.world && (
        <p className="mb-8 text-[15px] text-muted-foreground">
          You&apos;re invited to <strong className="font-semibold text-foreground">{invite.world}</strong>
          {invite.version && <> · Minecraft {invite.version}</>}.
        </p>
      )}
      <ol className="border-b border-white/[0.07]">
        <Step n={1}>
          Open <strong className="text-foreground">Minecraft: Java Edition</strong>
          {invite.version ? (
            <>
              , version <strong className="text-foreground">{invite.version}</strong>. Pick it in the launcher if it isn&apos;t
              there yet.
            </>
          ) : (
            <>, the same version as your friend&apos;s world.</>
          )}
        </Step>
        <Step n={2}>
          Choose <Ui>Multiplayer</Ui>, then <Ui>Add Server</Ui>.
        </Step>
        <Step n={3}>
          {invite.address ? (
            <>
              <span>Paste this into the server address:</span>
              <div className="mt-3 max-w-md">
                <CopyCommand command={invite.address} what="invite-address" />
              </div>
            </>
          ) : (
            <>Type the address your friend sent you into the server address. One wrong letter is enough to miss.</>
          )}
        </Step>
        <Step n={4}>
          Press <Ui>Done</Ui>, then <Ui>Join Server</Ui>. If it says you aren&apos;t on the list, tell your friend your exact
          Minecraft name: they let you in from their app.
        </Step>
      </ol>
      <p className="mt-10 text-[14px] leading-relaxed text-muted-foreground">
        You don&apos;t need Oreyard to join, only Minecraft. Your friend hosts the world on their own PC.
      </p>
    </div>
  )
}
