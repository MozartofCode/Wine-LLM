import { Suspense } from "react"
import { Nav } from "@/components/nav"
import { pageMeta } from "@/lib/site"
import { TasteGuide } from "./taste-guide"

export const metadata = pageMeta({
  title: "Wine tasting guide | Pour Decisions",
  description: "Taste wine step by step with a glass in hand: look, smell, sip, then see which grape your glass looks most like.",
  path: "/taste",
})

export default function TastePage() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-5xl px-4 py-8 sm:py-12">
        <Suspense>
          <TasteGuide />
        </Suspense>
      </main>
    </>
  )
}
