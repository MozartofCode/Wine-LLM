"use client"

import { Flame } from "lucide-react"
import { currentStreak, localDayKey } from "@/lib/progress"
import { levelFor, pointsFor } from "@/lib/rewards"
import { useProgress } from "@/lib/use-progress"

/** One badge for where you stand: days in a row, and your level. Not a link: My Cellar is already in the menu. Keeps its width while loading, so the menu doesn't jump. */
export function LevelChip() {
  const progress = useProgress()
  const level = progress ? levelFor(pointsFor(progress)) : null
  const streak = progress ? currentStreak(progress) : 0
  const today = progress?.streak.lastDay === localDayKey()
  const days = `${streak} ${streak === 1 ? "day" : "days"}`

  return (
    <p
      role="status"
      aria-label={level ? `${days} in a row${today ? "" : ", learn today to keep it"}. Level ${level.number}, ${level.name}` : "Your progress"}
      className="inline-flex min-w-[8.5rem] items-center justify-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900"
    >
      <span className={`inline-flex items-center gap-1 ${today ? "text-rose-700" : ""}`}>
        <Flame className="h-4 w-4" aria-hidden />
        {days}
      </span>
      <span aria-hidden className="h-3.5 w-px bg-amber-900/25" />
      <span>{level ? `Level ${level.number}` : "Level"}</span>
    </p>
  )
}
