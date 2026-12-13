"use client"

import { Accordion } from "@/components/ui/accordion"
import { track } from "@/lib/analytics"

/** The FAQ's accordion, counting which question is opened: it shows what people are unsure about. */
export function FaqAccordion({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <Accordion
      type="single"
      collapsible
      className={className}
      onValueChange={(question) => question && track("faq-open", { question: question.slice(0, 120) })}
    >
      {children}
    </Accordion>
  )
}
