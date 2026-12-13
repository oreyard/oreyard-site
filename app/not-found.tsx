import Link from "next/link"

import { CountMissing } from "@/components/site/count-reading"
import { World } from "@/components/site/world"

export default function NotFound() {
  return (
    <main className="relative isolate flex h-[100svh] min-h-[560px] flex-col items-center overflow-hidden bg-[#070c14] px-5 pt-[clamp(8rem,24svh,14rem)] text-center">
      <CountMissing />
      <World time="night" className="top-[35%]" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background/80" />
      <p className="relative font-pixel text-[13px] tracking-[0.16em] text-primary">404</p>
      <h1 className="relative mt-4 text-[clamp(2.6rem,7vw,5.5rem)] leading-[0.95] font-semibold tracking-[-0.05em]">
        Nobody&apos;s here.
      </h1>
      <p className="relative mt-5 max-w-sm text-[16px] text-foreground/70">This page doesn&apos;t exist, or it moved.</p>
      <Link
        href="/"
        className="relative mt-8 rounded-full bg-primary px-6 py-3 text-[15px] font-medium text-primary-foreground glow-green transition hover:brightness-110"
      >
        Back to the fire
      </Link>
    </main>
  )
}
