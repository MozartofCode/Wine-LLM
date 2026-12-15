"use client"

import Link from "next/link"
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
