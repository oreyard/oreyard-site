import Link from "next/link"
import Markdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"

import { Prose } from "@/components/site/page-header"
import { anchor } from "@/lib/learn"

function text(children: React.ReactNode): string {
  if (typeof children === "string" || typeof children === "number") return String(children)
  if (Array.isArray(children)) return children.map(text).join("")
  if (children && typeof children === "object" && "props" in children) {
    return text((children as { props: { children?: React.ReactNode } }).props.children)
  }
  return ""
}

const components: Components = {
  // Headings get anchors, so the contents list and search engines can link to them.
  h2: ({ children }) => <h2 id={anchor(text(children))}>{children}</h2>,
  h3: ({ children }) => <h3 id={anchor(text(children))}>{children}</h3>,
  a: ({ href = "", children }) =>
    href.startsWith("/") ? (
      <Link href={href}>{children}</Link>
    ) : (
      <a href={href} target="_blank" rel="noopener">
        {children}
      </a>
    ),
  table: ({ children }) => (
    <div className="my-6 overflow-x-auto rounded-xl ring-1 ring-white/10">
      <table className="w-full min-w-[34rem] border-collapse text-left text-[14px] leading-relaxed">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b border-white/10 bg-white/[0.03] px-4 py-3 font-medium text-foreground">{children}</th>,
  td: ({ children }) => <td className="border-b border-white/[0.06] px-4 py-3 align-top">{children}</td>,
  pre: ({ children }) => (
    <pre className="my-5 overflow-x-auto rounded-xl bg-black/40 p-4 text-[13px] leading-relaxed ring-1 ring-white/10 [&_code]:bg-transparent [&_code]:p-0">
      {children}
    </pre>
  ),
  blockquote: ({ children }) => <blockquote className="my-6 border-l-2 border-primary/60 pl-4 text-foreground/80">{children}</blockquote>,
}

/** An article's Markdown, in the site's reading style. */
export function ArticleBody({ markdown }: { markdown: string }) {
  return (
    <Prose className="[&_tr:last-child_td]:border-0">
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </Markdown>
    </Prose>
  )
}
