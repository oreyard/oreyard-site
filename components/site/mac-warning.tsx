/**
 * What to do when macOS won't open Oreyard the first time ("“Oreyard” Not Opened"), with a drawing of
 * the two screens and why it happens. Drawn like windows-warning.tsx, for the same reasons.
 */

/** A green ring with a step number, round the thing to click. */
function Mark({ n, wide, children }: { n: number; wide?: boolean; children: React.ReactNode }) {
  return (
    <span className={wide ? "relative flex w-full" : "relative inline-flex"}>
      <span className="absolute -inset-1.5 rounded-[8px] ring-2 ring-[#8be35c]" />
      <span className="absolute -top-3.5 -right-3.5 grid size-6 place-items-center rounded-full bg-[#8be35c] text-[12px] font-semibold text-[#06150a]">
        {n}
      </span>
      {children}
    </span>
  )
}

const MAC_FONT = "font-[-apple-system,BlinkMacSystemFont,'SF_Pro_Text',system-ui,sans-serif]"

/** macOS's message, simplified: the app's icon, what it says, and its two buttons. */
function Message() {
  return (
    <figure
      role="img"
      aria-label="Step 1: macOS says Oreyard was not opened. Click Done."
      className={`flex min-h-56 items-center justify-center rounded-xl bg-[#1c1c1e] p-6 ${MAC_FONT}`}
    >
      <div className="flex w-full max-w-[17rem] flex-col items-center rounded-2xl border border-white/10 bg-[#2c2c2e] px-5 pt-5 pb-4 text-center text-white shadow-[0_20px_60px_-20px_rgb(0_0_0/0.7)]">
        <img src="/logo.svg" alt="" width={44} height={44} className="size-11" />
        <p className="mt-3 text-[14px] font-semibold leading-tight">&ldquo;Oreyard&rdquo; Not Opened</p>
        <p className="mt-2 text-[11.5px] leading-snug text-white/75">
          Apple could not verify &ldquo;Oreyard&rdquo; is free of malware that may harm your Mac or compromise your privacy.
        </p>
        <div className="mt-4 flex w-full flex-col gap-2 text-[12.5px]">
          <Mark n={1} wide>
            <span className="w-full rounded-[7px] bg-[#0a84ff] py-1">Done</span>
          </Mark>
          <span className="w-full rounded-[7px] bg-white/[0.12] py-1">Move to Trash</span>
        </div>
      </div>
    </figure>
  )
}

/** System Settings, open at Privacy & Security, simplified. */
function Settings() {
  return (
    <figure
      role="img"
      aria-label="Step 2: in System Settings, Privacy & Security says Oreyard was blocked. Click Open Anyway."
      className={`flex min-h-56 overflow-hidden rounded-xl border border-white/10 bg-[#1e1e1e] text-white shadow-[0_20px_60px_-20px_rgb(0_0_0/0.6)] ${MAC_FONT}`}
    >
      <div className="hidden w-36 shrink-0 flex-col gap-1 border-r border-white/[0.06] bg-[#262626] p-3 text-[11.5px] text-white/70 sm:flex">
        <span className="mb-2 flex gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </span>
        <span className="px-2 py-1">General</span>
        <span className="px-2 py-1">Appearance</span>
        <span className="rounded-md bg-[#0a84ff] px-2 py-1 text-white">Privacy &amp; Security</span>
        <span className="px-2 py-1">Desktop &amp; Dock</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-5">
        <p className="text-[14px] font-semibold">Privacy &amp; Security</p>
        <p className="mt-5 text-[11px] font-semibold text-white/55">Security</p>
        <div className="mt-2 rounded-lg bg-white/[0.06] p-4">
          <p className="text-[11.5px] leading-snug text-white/75">Allow applications from</p>
          <p className="mt-1 text-[11.5px] text-white/90">App Store &amp; Known Developers</p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-4 border-t border-white/[0.08] pt-4">
            <p className="text-[11.5px] leading-snug text-white/85">&ldquo;Oreyard&rdquo; was blocked to protect your Mac.</p>
            <Mark n={2}>
              <span className="rounded-[7px] bg-white/[0.14] px-3 py-1 text-[12px]">Open Anyway</span>
            </Mark>
          </div>
        </div>
      </div>
    </figure>
  )
}

export function MacWarning({ version, releaseUrl }: { version?: string; releaseUrl?: string }) {
  const file = `Oreyard-${version || "0.1.11"}-macOS.dmg`
  return (
    <section id="mac-warning" aria-labelledby="mac-warning-title" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-28 sm:px-8">
      <h2 id="mac-warning-title" className="mb-3 text-[28px] font-semibold tracking-[-0.03em]">
        If macOS won&rsquo;t open it
      </h2>
      <p className="mb-10 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
        Open the .dmg and drag Oreyard to Applications. The first time you open Oreyard, macOS says it can&rsquo;t check it.
        Click <span className="text-foreground">Done</span>, then go to <span className="text-foreground">System Settings → Privacy &amp; Security</span>,
        scroll down to Oreyard and click <span className="text-foreground">Open Anyway</span>. macOS asks once more: click{" "}
        <span className="text-foreground">Open Anyway</span> again and type your Mac&rsquo;s password. After that, Oreyard opens like
        any other app.
      </p>

      <div className="mb-14 grid gap-8 sm:grid-cols-2">
        <Message />
        <Settings />
      </div>

      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <h3 className="mb-2 text-[17px] font-medium">Why macOS says that</h3>
          <p className="text-[14px] leading-relaxed text-muted-foreground">
            macOS opens apps straight away when they&rsquo;re signed by a developer who pays Apple every year. Oreyard is free and
            isn&rsquo;t signed by Apple, so macOS can&rsquo;t check who made it. The message is about not knowing the app, not about
            anything found in it.
          </p>
        </div>
        <div>
          <h3 className="mb-2 text-[17px] font-medium">How to check the file</h3>
          <p className="text-[14px] leading-relaxed text-muted-foreground">
            Every .dmg is built by GitHub from the{" "}
            <a href="https://github.com/oreyard/oreyard" className="text-foreground underline underline-offset-4">
              public code
            </a>
            , not on anyone&rsquo;s own computer. To be sure yours is that file, run{" "}
            <code className="font-mono text-[13px] break-all text-foreground/90">shasum -a 256 {file}</code> in Terminal, in the folder you
            saved it to, and compare the result with <code className="font-mono text-[13px] text-foreground/90">SHA256SUMS</code> on{" "}
            <a href={releaseUrl ?? "https://github.com/oreyard/oreyard/releases/latest"} className="text-foreground underline underline-offset-4">
              the release page
            </a>
            .
          </p>
        </div>
        <div>
          <h3 className="mb-2 text-[17px] font-medium">If the firewall asks about Java</h3>
          <p className="text-[14px] leading-relaxed text-muted-foreground">
            With the Mac&rsquo;s firewall on, macOS asks the first time a world starts whether Java may accept incoming
            connections. Allow it, or friends on your Wi-Fi can&rsquo;t join.
          </p>
        </div>
      </div>
    </section>
  )
}
