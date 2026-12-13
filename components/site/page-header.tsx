import { World } from "@/components/site/world"
import { cn } from "@/lib/utils"

/**
 * The top of every page but Home: a strip of the same land, low and quiet, with the page's title
 * over its sky. Night or day, so the pages don't all look the same.
 */
export function PageHeader({
  eyebrow,
  title,
  children,
  time = "day",
  className,
}: {
  eyebrow: string
  title: React.ReactNode
  children?: React.ReactNode
  time?: "day" | "night"
  className?: string
}) {
  return (
    <header className={cn("relative isolate", time === "day" ? "bg-[#0b1a22]" : "bg-[#070c14]", className)}>
      <div className="relative mx-auto max-w-6xl px-5 pt-36 sm:px-8 sm:pt-44">
        <p className="mb-5 font-pixel text-[12px] tracking-[0.16em] text-primary">{eyebrow}</p>
        <h1 className="max-w-3xl text-[clamp(2.6rem,6.4vw,5.25rem)] leading-[0.98] font-semibold tracking-[-0.045em] text-balance">
          {title}
        </h1>
        {children && <div className="mt-6 max-w-xl text-[17px] leading-relaxed text-foreground/70">{children}</div>}
      </div>
      {/* The land, below the words: it rises out of the sky and sinks into the page. */}
      <div className="relative h-[clamp(150px,22vw,320px)] [mask-image:linear-gradient(transparent,#000_35%)]">
        <World time={time} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-b from-transparent to-background" />
      </div>
    </header>
  )
}

/** The narrow column most pages' words sit in. */
export function Prose({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "text-[16px] leading-[1.75] text-foreground/75",
        "[&_h2]:mt-16 [&_h2]:mb-5 [&_h2]:scroll-mt-24 [&_h2]:text-[28px] [&_h2]:leading-tight [&_h2]:font-semibold [&_h2]:tracking-[-0.03em] [&_h2]:text-foreground [&>h2:first-child]:mt-0",
        "[&_h3]:mt-10 [&_h3]:mb-3 [&_h3]:text-[18px] [&_h3]:font-semibold [&_h3]:tracking-[-0.01em] [&_h3]:text-foreground",
        "[&_p]:my-4 [&_ul]:my-4 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2 [&_ul]:pl-5 [&_ul]:list-disc [&_ul]:marker:text-primary/70",
        "[&_ol]:my-4 [&_ol]:flex [&_ol]:flex-col [&_ol]:gap-2 [&_ol]:pl-5 [&_ol]:list-decimal [&_ol]:marker:font-mono [&_ol]:marker:text-[13px] [&_ol]:marker:text-primary/80",
        "[&_strong]:font-semibold [&_strong]:text-foreground",
        "[&_a]:text-foreground [&_a]:underline [&_a]:decoration-foreground/30 [&_a]:underline-offset-4 hover:[&_a]:decoration-foreground",
        "[&_code]:rounded-md [&_code]:bg-white/[0.06] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.86em] [&_code]:text-foreground/90",
        className,
      )}
    >
      {children}
    </div>
  )
}
