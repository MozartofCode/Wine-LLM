"use client"

import Link from "next/link"
import { Grape } from "lucide-react"
import { currentStreak, localDayKey } from "@/lib/progress"
import { levelFor, pointsFor } from "@/lib/rewards"
import { useProgress } from "@/lib/use-progress"

/** Keeps its width while loading, so the menu doesn't jump. */
export function LevelChip() {
  const progress = useProgress()
  const level = progress ? levelFor(pointsFor(progress)) : null
  return (
    <Link
      href="/cellar?tab=progress"
      aria-label={level ? `Level ${level.number}, ${level.name}. See your progress` : "Your progress"}
      className="inline-flex min-w-[4.75rem] justify-center rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900 hover:bg-amber-200"
    >
      {level ? `Level ${level.number}` : "Level"}
    </Link>
  )
}

/** The streak, always in sight. Dim until today's learning is done. */
export function StreakChip() {
  const progress = useProgress()
  const streak = progress ? currentStreak(progress) : 0
  const today = progress?.streak.lastDay === localDayKey()
  return (
    <Link
      href="/"
      aria-label={`${streak} ${streak === 1 ? "day" : "days"} in a row${today ? "" : ". Learn today to keep it"}`}
      className={`inline-flex min-w-[3.25rem] items-center justify-center gap-1 rounded-full px-2.5 py-1 text-sm font-semibold ${
        today ? "bg-rose-700 text-white hover:bg-rose-800" : "bg-rose-100 text-rose-900 hover:bg-rose-200"
      }`}
    >
      <Grape className="h-4 w-4" aria-hidden />
      {streak}
    </Link>
  )
}
