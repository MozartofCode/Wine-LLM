import { Suspense } from "react"
import { ExploreContent } from "./explore-content"

export const metadata = {
  title: "Explore wines | Pour Decisions",
  description: "Search 111,567 reviewed wines by winery, grape, country and price.",
}

export default function ExplorePage() {
  return (
    <Suspense fallback={null}>
      <ExploreContent />
    </Suspense>
  )
}
