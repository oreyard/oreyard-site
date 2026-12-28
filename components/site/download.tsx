"use client"

import { ArrowDownToLine, ArrowUpRight, Terminal } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { useState } from "react"

import LightRays from "@/components/LightRays"
import RubberSegment from "@/components/RubberSegment"
import StarBorder from "@/components/StarBorder"
import { Button } from "@/components/ui/button"
import { CopyCommand } from "@/components/site/copy-command"
import { AppleIcon, LinuxIcon, WindowsIcon } from "@/components/site/brand"
import { useOs } from "@/lib/browser"
import { day, megabytes, type Asset } from "@/lib/release"

type Props = {
  version: string
  date: string
  releaseUrl: string
  windows?: Asset
  linux?: Asset
  /** Ubuntu, Debian, Linux Mint, Pop!_OS. From 0.1.10. */
  deb?: Asset
  /** Fedora, openSUSE. From 0.1.10. */
  rpm?: Asset
  /** One file for Apple's chips and Intel. From 0.1.11; missing from a release whose Mac build failed. */
  mac?: Asset
  /** Off on the Download page, whose header already says it. */
  heading?: boolean
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-14 flex-col gap-2 border-b px-5 py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <span className="text-[14px] font-medium">{label}</span>
      <div className="flex min-w-0 items-center gap-2 sm:max-w-[70%]">{children}</div>
    </div>
  )
}

function Pill({ href, children }: { href?: string; children: React.ReactNode }) {
  if (!href) return null
  return (
    <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 rounded-lg px-3 font-mono text-[12px] font-normal">
      <a href={href}>{children}</a>
    </Button>
  )
}

type System = "windows" | "mac" | "linux"

const SYSTEMS: Record<System, { label: string; name: string; Icon: typeof WindowsIcon; button: string }> = {
  windows: { label: "Windows", name: "Windows", Icon: WindowsIcon, button: "Download the installer" },
  mac: { label: "macOS", name: "Mac", Icon: AppleIcon, button: "Download the .dmg" },
  linux: { label: "Linux", name: "Linux", Icon: LinuxIcon, button: "Download the AppImage" },
}

/** Sonora-style: the system on the left with one big button, every other way on the right. */
export function Download(props: Props) {
  const os = useOs()
  const [tab, setTab] = useState<string | undefined>(undefined)
  // The Mac only gets a tab when the release has its file.
  const systems: System[] = props.mac ? ["windows", "mac", "linux"] : ["windows", "linux"]
  const yours = os === "windows" || (os === "mac" && props.mac) ? os : "linux"
  const shown = tab ?? yours
  const still = useReducedMotion()
  return (
    <section id="download" aria-labelledby="download-title" className="relative isolate scroll-mt-20 overflow-hidden">
      {/* Green light falls on the download, from above. */}
      <div className="absolute inset-x-0 top-0 -z-10 h-[520px] opacity-60 [mask-image:linear-gradient(transparent,#000_20%,transparent)]">
        <LightRays raysOrigin="top-center" raysColor="#7fdc6a" raysSpeed={0.6} lightSpread={0.9} rayLength={1.4} intensity={0.55} fadeDistance={0.9} saturation={0.9} followMouse mouseInfluence={0.08} />
      </div>
      <div className={`mx-auto max-w-6xl px-5 sm:px-8 ${props.heading === false ? "pt-4 pb-24" : "py-28 sm:py-36"}`}>
        {/* The title on the left and the systems on the right, on one line. */}
        <div className="mb-12 flex flex-wrap items-center justify-between gap-6 sm:mb-16">
          <h2
            id="download-title"
            className={props.heading === false ? "sr-only" : "text-[clamp(1.75rem,3vw,2.25rem)] leading-none font-semibold tracking-[-0.03em]"}
          >
            Download
          </h2>
          <RubberSegment
            aria-label="System"
            items={systems.map((system) => {
              const { label, Icon } = SYSTEMS[system]
              return { value: system, label, icon: <Icon className="size-3.5" /> }
            })}
            value={shown}
            onChange={setTab}
            size="md"
            trackColor="rgb(255 255 255 / 0.06)"
            thumbColor="rgb(255 255 255 / 0.14)"
            textColor="#9aa59f"
            activeTextColor="#f2f5f2"
          />
        </div>

        {systems.map((system) => {
          const { name, Icon, button } = SYSTEMS[system]
          const app = system === "windows" ? props.windows : system === "mac" ? props.mac : props.linux
          return (
            <motion.div
              key={system}
              hidden={system !== shown}
              // The system picked comes in from a little below; the other waits, faded, for its turn.
              initial={false}
              animate={system === shown ? { opacity: 1, y: 0 } : { opacity: 0, y: still ? 0 : 10 }}
              transition={{ duration: still ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-16"
            >
              <div className="flex flex-col justify-end">
                <div className="flex size-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
                  <Icon className="size-7" />
                </div>
                <h3 className="mt-8 text-[clamp(1.8rem,3vw,2.5rem)] leading-tight font-medium tracking-[-0.03em]">
                  Oreyard for {name}
                </h3>
                <p className="mt-2 font-mono text-[12px] text-muted-foreground">
                  {props.version ? `v${props.version} · ${day(props.date)}` : "Newest version, from GitHub"}
                  {app && <> · {megabytes(app.size)}</>}
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <StarBorder
                    as="a"
                    href={app?.url ?? props.releaseUrl}
                    color="#d9ffc9"
                    trailColor="#8be35c"
                    duration={4}
                    radius={999}
                    hover="brighten"
                    backgroundColor="#5fc655"
                    textColor="#06150a"
                    className="glow-green"
                  >
                    <span className="flex h-12 items-center gap-2.5 px-6 text-[15px] font-medium">
                      <ArrowDownToLine className="size-[18px]" />
                      {button}
                    </span>
                  </StarBorder>
                  <Button asChild variant="ghost" size="lg" className="h-12 gap-1.5 rounded-full px-4 text-muted-foreground hover:text-foreground">
                    <a href={props.releaseUrl} target="_blank" rel="noreferrer">
                      What&rsquo;s new <ArrowUpRight className="size-4" />
                    </a>
                  </Button>
                </div>
                <p className="mt-6 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
                  {system === "windows" ? (
                    <>
                      64-bit Windows. Windows may warn you the first time, because the installer isn&rsquo;t signed yet: choose More
                      info, then Run anyway.{" "}
                      <a href="/download#windows-warning" data-track="windows-warning" className="text-foreground underline underline-offset-4">
                        Show me
                      </a>
                    </>
                  ) : system === "mac" ? (
                    <>
                      macOS 11 or newer, one file for Apple&rsquo;s chips and Intel. Open it and drag Oreyard to Applications. The
                      first time, macOS won&rsquo;t open it, because it isn&rsquo;t signed by Apple: go to System Settings → Privacy
                      &amp; Security and click Open Anyway.{" "}
                      <a href="/download#mac-warning" data-track="mac-warning" className="text-foreground underline underline-offset-4">
                        Show me
                      </a>
                    </>
                  ) : (
                    "64-bit Linux. Ubuntu, Debian, Mint: the .deb. Fedora, openSUSE: the .rpm. Any other: the AppImage, made runnable, then opened."
                  )}
                </p>
              </div>

              <div className="overflow-hidden rounded-[20px] border border-white/[0.08] bg-[#0c100f]/90 backdrop-blur">
                {system === "windows" ? (
                  <Row label="Installer">
                    <Pill href={app?.url}>
                      .exe <ArrowDownToLine className="size-3.5" />
                    </Pill>
                  </Row>
                ) : system === "mac" ? (
                  <Row label="Apple chips and Intel">
                    <Pill href={app?.url}>
                      .dmg <ArrowDownToLine className="size-3.5" />
                    </Pill>
                  </Row>
                ) : (
                  <>
                    {props.deb && (
                      <Row label="Ubuntu, Debian, Mint">
                        <Pill href={props.deb.url}>
                          .deb <ArrowDownToLine className="size-3.5" />
                        </Pill>
                      </Row>
                    )}
                    {props.rpm && (
                      <Row label="Fedora, openSUSE">
                        <Pill href={props.rpm.url}>
                          .rpm <ArrowDownToLine className="size-3.5" />
                        </Pill>
                      </Row>
                    )}
                    <Row label="AppImage">
                      <Pill href={app?.url}>
                        x86_64 <ArrowDownToLine className="size-3.5" />
                      </Pill>
                    </Row>
                    <Row label="Make it runnable">
                      <CopyCommand command={`chmod +x ${app?.name ?? "Oreyard-*.AppImage"}`} what="linux-run" />
                    </Row>
                  </>
                )}
                <Row label="Command line">
                  <span className="flex items-center gap-1.5 font-mono text-[12px] text-muted-foreground">
                    <Terminal className="size-3.5" /> oreyard, comes with the app
                  </span>
                </Row>
                <Row label="Source code">
                  <Pill href="https://github.com/oreyard/oreyard">
                    GitHub <ArrowUpRight className="size-3.5" />
                  </Pill>
                </Row>
                <Row label="All versions">
                  <Pill href="https://github.com/oreyard/oreyard/releases">
                    Releases <ArrowUpRight className="size-3.5" />
                  </Pill>
                </Row>
                {!props.mac && (
                  <Row label="macOS">
                    <span className="text-[13px] text-muted-foreground">Not in this version</span>
                  </Row>
                )}
              </div>
            </motion.div>
          )
        })}
      </div>
    </section>
  )
}
