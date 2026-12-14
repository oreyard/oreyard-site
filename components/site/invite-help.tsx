"use client"

import { useState } from "react"

import { CopyCommand } from "@/components/site/copy-command"
import { track } from "@/lib/analytics"
import { cn } from "@/lib/utils"

import type { Invite } from "@/components/site/invite"

type Problem = { id: string; says: string; answer: (invite: Invite) => React.ReactNode }

/** Whoever sent the invite, by name when the link says. */
const host = (invite: Invite) => invite.from ?? "your friend"

/** The address with its port, for when Minecraft (or TLauncher) can't find the port itself. */
function WithPort({ invite, before }: { invite: Invite; before: string }) {
  if (!invite.port) return null
  return (
    <div className="mt-3">
      <p>{before}</p>
      <div className="mt-2 max-w-md">
        <CopyCommand command={invite.port} what="invite-address" />
      </div>
    </div>
  )
}

/**
 * What Minecraft says when joining fails, the reasons it fails most (see the research note "What Minecraft
 * hosts ask for"), and what the friend can do about each.
 */
const PROBLEMS: Problem[] = [
  {
    id: "unknown-host",
    says: "Unknown host",
    answer: (invite) => (
      <>
        <p>Minecraft can&apos;t find the address. Check it letter by letter: one wrong letter is enough.</p>
        <WithPort invite={invite} before="If it's right, your internet can't look it up. Paste this instead:" />
      </>
    ),
  },
  {
    id: "timed-out",
    says: "Connection timed out, or refused",
    answer: (invite) => (
      <>
        <p>
          Ask {host(invite)} whether the world is on: Oreyard shows a green dot when it is. If it&apos;s on, your internet
          may be blocking it. Try again on your phone&apos;s hotspot: if that works, it&apos;s your internet provider.
        </p>
        <WithPort invite={invite} before="Using TLauncher? It needs the address with the port:" />
      </>
    ),
  },
  {
    id: "not-on-list",
    says: "You are not whitelisted on this server",
    answer: (invite) => (
      <p>
        The world only lets in friends on its list. Send {host(invite)} your exact Minecraft name, letter by letter: they
        add you in Oreyard, and you can join a moment later.
      </p>
    ),
  },
  {
    id: "version",
    says: "Incompatible or outdated client",
    answer: (invite) => (
      <p>
        Your Minecraft is a different version from the world&apos;s.{" "}
        {invite.version ? (
          <>
            Pick <strong className="text-foreground">{invite.version}</strong>
          </>
        ) : (
          <>Ask {host(invite)} which version it is, and pick it</>
        )}{" "}
        in the launcher: Installations, then New installation, then the version. Then join again.
      </p>
    ),
  },
  {
    id: "verify-username",
    says: "Failed to verify username",
    answer: (invite) => (
      <p>
        {invite.account === "bought" ? (
          <>This world only lets in bought Minecraft accounts. </>
        ) : (
          <>The world checked your Minecraft account and couldn&apos;t. </>
        )}
        Open Minecraft from the official launcher, signed in with a bought account, then join again. Players without
        one, on TLauncher for example, can only join worlds that let any account in: ask {host(invite)}.
      </p>
    ),
  },
  {
    id: "multiplayer-off",
    says: "Multiplayer is disabled",
    answer: () => (
      <p>
        It&apos;s a setting of your Microsoft account, often on a child&apos;s account. In the account&apos;s Xbox privacy
        settings, allow joining multiplayer games. On a child&apos;s account a parent changes it, in Microsoft Family Safety.
      </p>
    ),
  },
]

/** "Can't join? What do you see?": one button for each message, and what to do about the one picked. */
export function InviteHelp({ invite }: { invite: Invite }) {
  const [open, setOpen] = useState<string | null>(null)
  const problem = PROBLEMS.find((each) => each.id === open)
  return (
    <section className="mt-14" aria-labelledby="cant-join">
      <h2 id="cant-join" className="text-[20px] font-semibold tracking-tight text-foreground">
        Can&apos;t join? What do you see?
      </h2>
      <div className="mt-5 flex flex-wrap gap-2">
        {PROBLEMS.map((each) => (
          <button
            key={each.id}
            type="button"
            aria-pressed={each.id === open}
            aria-controls="cant-join-answer"
            onClick={() => {
              const opening = each.id !== open
              setOpen(opening ? each.id : null)
              if (opening) track("invite-help", { problem: each.id })
            }}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[14px] ring-1 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary",
              each.id === open
                ? "bg-primary/15 text-foreground ring-primary/50"
                : "bg-white/[0.04] text-foreground/75 ring-white/10 hover:bg-white/[0.08] hover:text-foreground",
            )}
          >
            &ldquo;{each.says}&rdquo;
          </button>
        ))}
      </div>
      <div id="cant-join-answer" aria-live="polite">
        {problem && (
          <div className="mt-5 rounded-2xl bg-white/[0.04] p-5 text-[15.5px] leading-7 text-foreground/80 ring-1 ring-white/10">
            {problem.answer(invite)}
          </div>
        )}
      </div>
      <p className="mt-6 text-[14px] leading-relaxed text-muted-foreground">
        Something else? Send {host(invite)} a photo of the message: Oreyard shows them who tried to join and why.
      </p>
    </section>
  )
}
