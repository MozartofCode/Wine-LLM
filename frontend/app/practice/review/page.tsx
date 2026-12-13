import { Suspense } from "react"
import Link from "next/link"
import { Nav } from "@/components/nav"
import { ReviewSession } from "@/components/study/review-session"

export const metadata = {
  title: "Review cards | Pour Decisions",
  description: "Spaced-repetition wine flashcards: terms, grapes, regions and lesson questions, brought back just before you forget them.",
}

export default function ReviewPage() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-2xl px-4 py-8 sm:py-12">
        <div className="mb-6 flex items-baseline justify-between gap-4">
          <h1 className="text-3xl text-ink">Review</h1>
          <Link href="/practice" className="text-sm font-medium text-ink/70 hover:text-ink">
            Stop for now
          </Link>
        </div>
        <Suspense fallback={null}>
          <ReviewSession />
        </Suspense>
      </main>
    </>
  )
}
