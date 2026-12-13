import { Suspense } from "react"
import { CompareContent } from "./compare-content"

export const metadata = {
  title: "Compare wines | Pour Decisions",
  description: "Put up to three wines side by side: price, grape, region and tasting note.",
}

export default function ComparePage() {
  return (
    <Suspense fallback={null}>
      <CompareContent />
    </Suspense>
  )
}
