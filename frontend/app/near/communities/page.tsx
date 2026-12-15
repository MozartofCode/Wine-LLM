import { Suspense } from "react"
import { notFound } from "next/navigation"
import { Nav } from "@/components/nav"
import { NEAR_ME } from "@/lib/features"
import { CommunitiesContent } from "./communities-content"

export const metadata = {
  title: "Wine Communities Near You",
  description: "Find wine clubs, classes, tastings and festivals near you, or add one you know.",
}

export default function CommunitiesPage() {
  if (!NEAR_ME) notFound()
  return (
    <div className="min-h-screen">
      <Nav />
      <Suspense fallback={null}>
        <CommunitiesContent />
      </Suspense>
    </div>
  )
}
