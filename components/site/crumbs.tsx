import Link from "next/link"

/** Where this page sits: Oreyard › Learn › This page. Search engines show it too. */
export function Crumbs({ items }: { items: [name: string, href?: string][] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 font-pixel text-[11px] tracking-[0.14em] text-foreground/45 uppercase">
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <Link href="/" className="transition-colors hover:text-foreground">
            Oreyard
          </Link>
        </li>
        {items.map(([name, href]) => (
          <li key={name} className="flex items-center gap-2">
            <span aria-hidden>›</span>
            {href ? (
              <Link href={href} className="transition-colors hover:text-foreground">
                {name}
              </Link>
            ) : (
              <span aria-current="page" className="text-primary">
                {name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
