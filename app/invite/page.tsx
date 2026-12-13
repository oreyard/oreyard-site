import type { Metadata } from "next"

import { InviteSteps } from "@/components/site/invite"
import { PageHeader } from "@/components/site/page-header"

export const metadata: Metadata = {
  title: "Join a friend's world",
  description: "A friend invited you to their Minecraft world. Here's how to join.",
  robots: { index: false },
}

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
