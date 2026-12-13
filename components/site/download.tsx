"use client"

import { ArrowDownToLine, ArrowUpRight, Terminal } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CopyCommand } from "@/components/site/copy-command"
import { LinuxIcon, WindowsIcon } from "@/components/site/brand"
import { useOs } from "@/lib/browser"
import { day, megabytes, type Asset } from "@/lib/release"

type Props = {
  version: string
  date: string
  releaseUrl: string
  windows?: Asset
  linux?: Asset
  cliVersion: string
  cliWindows?: Asset
  cliLinux?: Asset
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

/** Sonora-style: the system on the left with one big button, every other way on the right. */
export function Download(props: Props) {
  const os = useOs()
  const [tab, setTab] = useState<string | undefined>(undefined)
  const shown = tab ?? (os === "windows" ? "windows" : "linux")
  return (
    <section id="download" aria-labelledby="download-title" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24 sm:px-8 sm:py-28">
      <Tabs value={shown} onValueChange={setTab}>
        <div className="mb-12 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-4">
            <p className="font-mono text-[12px] tracking-wide text-muted-foreground">DOWNLOAD</p>
            <h2 id="download-title" className="text-[clamp(2.4rem,5.6vw,4.75rem)] leading-[1] font-medium tracking-[-0.04em]">
              Get Oreyard.
            </h2>
          </div>
          <TabsList className="h-11 rounded-full p-1">
            <TabsTrigger value="windows" className="h-9 gap-2 rounded-full px-4">
              <WindowsIcon className="size-3.5" /> Windows
            </TabsTrigger>
            <TabsTrigger value="linux" className="h-9 gap-2 rounded-full px-4">
              <LinuxIcon className="size-3.5" /> Linux
            </TabsTrigger>
          </TabsList>
        </div>

        {(["windows", "linux"] as const).map((system) => {
          const Icon = system === "windows" ? WindowsIcon : LinuxIcon
          const app = system === "windows" ? props.windows : props.linux
          const cli = system === "windows" ? props.cliWindows : props.cliLinux
          return (
            <TabsContent key={system} value={system} className="grid gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
              <div className="flex flex-col justify-end">
                <div className="flex size-16 items-center justify-center rounded-2xl border bg-card">
                  <Icon className="size-7" />
                </div>
                <h3 className="mt-8 text-[clamp(1.8rem,3vw,2.5rem)] leading-tight font-medium tracking-[-0.03em]">
                  Oreyard for {system === "windows" ? "Windows" : "Linux"}
                </h3>
                <p className="mt-2 font-mono text-[12px] text-muted-foreground">
                  v{props.version} · {day(props.date)}
                  {app && <> · {megabytes(app.size)}</>}
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Button asChild size="lg" className="h-12 gap-2.5 rounded-full px-6 text-[15px] glow-green hover:bg-primary hover:brightness-110">
                    <a href={app?.url ?? props.releaseUrl}>
                      <ArrowDownToLine className="size-[18px]" />
                      {system === "windows" ? "Download the installer" : "Download the AppImage"}
                    </a>
                  </Button>
                  <Button asChild variant="ghost" size="lg" className="h-12 gap-1.5 rounded-full px-4 text-muted-foreground hover:text-foreground">
                    <a href={props.releaseUrl} target="_blank" rel="noreferrer">
                      What&rsquo;s new <ArrowUpRight className="size-4" />
                    </a>
                  </Button>
                </div>
                <p className="mt-6 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
                  {system === "windows"
                    ? "64-bit Windows. Windows may warn you the first time, because the installer isn't signed yet: choose More info, then Run anyway."
                    : "64-bit Linux. Make the file runnable, then open it: Oreyard adds itself to your apps."}
                </p>
              </div>

              <div className="overflow-hidden rounded-[20px] border bg-card">
                {system === "windows" ? (
                  <Row label="Installer">
                    <Pill href={app?.url}>
                      .exe <ArrowDownToLine className="size-3.5" />
                    </Pill>
                  </Row>
                ) : (
                  <>
                    <Row label="AppImage">
                      <Pill href={app?.url}>
                        x86_64 <ArrowDownToLine className="size-3.5" />
                      </Pill>
                    </Row>
                    <Row label="Make it runnable">
                      <CopyCommand command={`chmod +x ${app?.name ?? "Oreyard-*.AppImage"}`} />
                    </Row>
                  </>
                )}
                <Row label="Command line">
                  <span className="hidden items-center gap-1.5 font-mono text-[12px] text-muted-foreground sm:flex">
                    <Terminal className="size-3.5" /> oreyard v{props.cliVersion}
                  </span>
                  <Pill href={cli?.url}>
                    {system === "windows" ? ".zip" : ".tar.gz"} <ArrowDownToLine className="size-3.5" />
                  </Pill>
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
                <Row label="macOS">
                  <span className="text-[13px] text-muted-foreground">Not yet</span>
                </Row>
              </div>
            </TabsContent>
          )
        })}
      </Tabs>
    </section>
  )
}
