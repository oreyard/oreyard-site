/** Structured data for search engines and AI assistants, as a JSON-LD script. */
export function JsonLd({ data }: { data: object }) {
  // "<" is escaped so the JSON can never close the script tag early.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
}
