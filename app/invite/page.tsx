import type { Metadata } from "next"

import { InviteSteps } from "@/components/site/invite"
import { PageHeader } from "@/components/site/page-header"
import { pageMeta } from "@/lib/seo"

export const metadata: Metadata = pageMeta({
  title: "Join a friend's Minecraft world",
  description: "A friend invited you to their Minecraft world. Here's how to join in a minute.",
  path: "/invite",
  image: "invite",
  noindex: true,
})

export default function InvitePage() {
  return (
    <main>
      <PageHeader eyebrow="YOU'RE INVITED" title="Come round the fire.">
        A friend runs a Minecraft world on their PC and wants you in it. Joining takes a minute.
      </PageHeader>
      <InviteSteps />
    </main>
  )
}
