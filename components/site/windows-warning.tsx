/**
 * What to do when Windows stops the installer ("Windows protected your PC"), with a drawing of the
 * two screens and why it happens. A drawing, not a photo: it reads at any size and stays in the site's look.
 */

/** A green ring with a step number, round the thing to click. */
function Mark({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <span className="relative inline-flex">
      <span className="absolute -inset-1.5 rounded-[6px] ring-2 ring-[#8be35c]" />
      <span className="absolute -top-3.5 -right-3.5 grid size-6 place-items-center rounded-full bg-[#8be35c] text-[12px] font-semibold text-[#06150a]">
        {n}
      </span>
      {children}
    </span>
  )
}

/** One of Windows' blue SmartScreen screens, simplified. */
function Screen({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <figure className="flex flex-col gap-3">
      <div
        role="img"
        aria-label={label}
        className="flex min-h-56 flex-col rounded-xl bg-[#0b5cad] p-6 text-left font-[Segoe_UI,system-ui,sans-serif] text-white shadow-[0_20px_60px_-20px_rgb(0_0_0/0.6)]"
      >
        <p className="text-[19px] font-semibold leading-tight">Windows protected your PC</p>
        {children}
      </div>
    </figure>
  )
}

export function WindowsWarning({ version, releaseUrl }: { version?: string; releaseUrl?: string }) {
  const file = `Oreyard-${version ?? "0.1.7"}-Setup.exe`
  return (
    <section id="windows-warning" aria-labelledby="windows-warning-title" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-28 sm:px-8">
      <h2 id="windows-warning-title" className="mb-3 text-[28px] font-semibold tracking-[-0.03em]">
        If Windows warns you
      </h2>
      <p className="mb-10 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
        The first time you open the installer, Windows may say <span className="text-foreground">&ldquo;Windows protected your PC&rdquo;</span>.
        Click <span className="text-foreground">More info</span>, then <span className="text-foreground">Run anyway</span>. Oreyard installs
        just for you, with no administrator password.
      </p>

      <div className="mb-14 grid gap-8 sm:grid-cols-2">
        <Screen label="Step 1: Windows says it protected your PC. Click More info.">
          <p className="mt-4 text-[13px] leading-relaxed text-white/85">
            Microsoft Defender SmartScreen prevented an unrecognized app from starting. Running this app might put your PC at risk.
          </p>
          <p className="mt-3 text-[13px]">
            <Mark n={1}>
              <span className="underline underline-offset-2">More info</span>
            </Mark>
          </p>
          <div className="mt-auto flex justify-end pt-6">
            <span className="rounded-[4px] border border-white/60 px-5 py-1.5 text-[13px]">Don&rsquo;t run</span>
          </div>
        </Screen>
        <Screen label={`Step 2: Windows shows the app, ${file}. Click Run anyway.`}>
          <p className="mt-4 text-[13px] leading-relaxed text-white/85">
            App: <span className="break-all">{file}</span>
            <br />
            Publisher: Unknown publisher
          </p>
          <div className="mt-auto flex justify-end gap-3 pt-6">
            <Mark n={2}>
              <span className="rounded-[4px] border border-white/60 px-5 py-1.5 text-[13px]">Run anyway</span>
            </Mark>
            <span className="rounded-[4px] border border-white/60 px-5 py-1.5 text-[13px]">Don&rsquo;t run</span>
          </div>
        </Screen>
      </div>

      <div className="grid max-w-4xl gap-10 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 text-[17px] font-medium">Why Windows says that</h3>
          <p className="text-[14px] leading-relaxed text-muted-foreground">
            Windows trusts installers that are signed with a paid certificate and that many people have already run. Oreyard is free
            and new, and its installer isn&rsquo;t signed yet, so Windows doesn&rsquo;t recognise it. The warning is about not knowing
            the app, not about anything found in it.
          </p>
        </div>
        <div>
          <h3 className="mb-2 text-[17px] font-medium">How to check the file</h3>
          <p className="text-[14px] leading-relaxed text-muted-foreground">
            Every installer is built by GitHub from the{" "}
            <a href="https://github.com/oreyard/oreyard" className="text-foreground underline underline-offset-4">
              public code
            </a>
            , not on anyone&rsquo;s own PC. To be sure yours is that file, run{" "}
            <code className="font-mono text-[13px] text-foreground/90">Get-FileHash .\{file}</code> in PowerShell, in the folder you saved it to, and compare the
            result with <code className="font-mono text-[13px] text-foreground/90">SHA256SUMS</code> on{" "}
            <a href={releaseUrl ?? "https://github.com/oreyard/oreyard/releases/latest"} className="text-foreground underline underline-offset-4">
              the release page
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  )
}
