"use client"

import Link from "next/link"
import { localDayKey } from "@/lib/progress"
import { nextLesson } from "@/lib/study/next-lesson"
import { dueCards } from "@/lib/study/session"
import { useProgress } from "@/lib/use-progress"

const primary = "rounded-full bg-rose-700 px-6 py-3 text-base font-semibold text-white hover:bg-rose-800"
const secondary = "rounded-full border border-ink/25 bg-white px-6 py-3 text-base font-semibold text-ink hover:border-ink/50"

/** Newcomers get a first step; everyone else picks up where they stopped. */
export function ContinueLearning() {
  const progress = useProgress()
  const started = progress != null && (progress.stamps.length > 0 || Object.keys(progress.cards).length > 0)
  const next = nextLesson(progress?.stamps ?? [])
  const due = progress ? dueCards(progress.cards, localDayKey()).length : 0

  if (!started) {
    return (
      <div className="flex flex-wrap gap-3">
        <Link href={next!.href} className={primary}>
          Start the first lesson
        </Link>
        <Link href="/learn" className={secondary}>
          See the whole course
        </Link>
      </div>
    )
  }

  return (
    <div>
      {next && (
        <p className="mb-4 text-ink/75">
          Next up in {next.trackTitle}: <span className="font-semibold text-ink">{next.title}</span>
          {next.minutes && `, ${next.minutes} minutes`}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {next && (
          <Link href={next.href} className={due > 0 ? secondary : primary}>
            Continue learning
          </Link>
        )}
        <Link href="/practice/review" className={due > 0 || !next ? primary : secondary}>
          {due > 0 ? `Review ${due} ${due === 1 ? "card" : "cards"}` : "Practise new cards"}
        </Link>
      </div>
    </div>
  )
}
