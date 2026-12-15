import { Suspense } from "react"
import { notFound } from "next/navigation"
import { Nav } from "@/components/nav"
import { NEAR_ME } from "@/lib/features"
import { NearContent } from "./near-content"

export const metadata = {
  title: "Wine Near Me",
  description: "Find wine bars, wine shops, wineries and wine communities near you, then plan a wine crawl.",
}

export default function NearPage() {
  if (!NEAR_ME) notFound()
  return (
    <div className="min-h-screen">
      <Nav />
      <Suspense fallback={null}>
        <NearContent />
      </Suspense>
    </div>
  )
}
