import Link from "next/link"
import Markdown, { type Components } from "react-markdown"
import remarkGfm from "remark-gfm"

import { Prose } from "@/components/site/page-header"
import { anchor } from "@/lib/learn"

type Node = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: Node[] }

function words(node: Node): string {
  return node.type === "text" ? (node.value ?? "") : (node.children ?? []).map(words).join("")
}

/** Gives every table cell its column's name, so a phone can show each row as a labelled card. */
function labelCells() {
  return (tree: Node) => {
    const walk = (node: Node) => {
      if (node.tagName === "table") {
        const rows = (node.children ?? []).flatMap((part) => (part.children ?? []).filter((row) => row.tagName === "tr"))
        const names = (rows[0]?.children ?? []).filter((cell) => cell.tagName === "th").map(words)
        for (const row of rows.slice(1)) {
          ;(row.children ?? []).filter((cell) => cell.tagName === "td").forEach((cell, i) => {
            cell.properties = { ...cell.properties, dataLabel: names[i] ?? "" }
          })
        }
      }
      node.children?.forEach(walk)
    }
    walk(tree)
  }
}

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
  // On a phone each row is a card, every value under its column's name; wider, a normal table.
  table: ({ children }) => (
    <div className="my-6 sm:overflow-x-auto sm:rounded-xl sm:ring-1 sm:ring-white/10">
      <table className="w-full border-collapse text-left text-[14px] leading-relaxed max-sm:block sm:min-w-[34rem] max-sm:[&_tbody]:flex max-sm:[&_tbody]:flex-col max-sm:[&_tbody]:gap-3 max-sm:[&_thead]:sr-only">
        {children}
      </table>
    </div>
  ),
  tr: ({ children }) => <tr className="max-sm:block max-sm:rounded-xl max-sm:bg-white/[0.03] max-sm:p-4 max-sm:ring-1 max-sm:ring-white/10">{children}</tr>,
  th: ({ children }) => <th className="border-b border-white/10 bg-white/[0.03] px-4 py-3 font-medium text-foreground">{children}</th>,
  td: ({ children, node, ...props }) => (
    <td
      data-label={(props as Record<string, string>)["data-label"] ?? (node?.properties?.dataLabel as string | undefined)}
      className="border-b border-white/[0.06] px-4 py-3 align-top max-sm:block max-sm:border-0 max-sm:px-0 max-sm:py-1 max-sm:first:pb-2 max-sm:first:text-[15px] max-sm:first:font-medium max-sm:first:text-foreground max-sm:[&:not(:first-child)]:before:block max-sm:[&:not(:first-child)]:before:font-mono max-sm:[&:not(:first-child)]:before:text-[11px] max-sm:[&:not(:first-child)]:before:tracking-wide max-sm:[&:not(:first-child)]:before:text-foreground/45 max-sm:[&:not(:first-child)]:before:uppercase max-sm:[&:not(:first-child)]:before:content-[attr(data-label)]"
    >
      {children}
    </td>
  ),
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
      <Markdown remarkPlugins={[remarkGfm]} rehypePlugins={[labelCells]} components={components}>
        {markdown}
      </Markdown>
    </Prose>
  )
}
