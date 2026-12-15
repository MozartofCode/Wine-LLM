"use client"

import { currentStreak } from "@/lib/progress"
import { levelFor, pointsFor } from "@/lib/rewards"
import { useProgress } from "@/lib/use-progress"

/** Level, points and streak: the glass fills as you get closer to the next level. */
export function LevelCard() {
  const progress = useProgress()
  const points = progress ? pointsFor(progress) : 0
  const level = levelFor(points)
  const streak = progress ? currentStreak(progress) : 0
  const top = points === 0 ? 80 : 68 - level.share * 48

  return (
    <section aria-label="Your level" className="flex items-center gap-5 rounded-3xl bg-amber-100 p-5 sm:gap-7 sm:p-7">
      <svg viewBox="0 0 80 130" className="h-32 shrink-0 sm:h-36" aria-hidden>
        <defs>
          <clipPath id="level-bowl">
            <path d="M14 8 H66 C70 46 62 78 40 80 C18 78 10 46 14 8Z" />
          </clipPath>
        </defs>
        <rect x="0" width="80" height="80" y={top} fill="#7A1836" clipPath="url(#level-bowl)" className="transition-all duration-700" />
        <path d="M14 8 H66 C70 46 62 78 40 80 C18 78 10 46 14 8Z M40 80 V120 M20 122 H60" fill="none" stroke="#3F3416" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="min-w-0">
        <h2 className="text-2xl text-amber-950 sm:text-3xl">{level.name}</h2>
        <p className="mt-1 text-amber-900">
          Level {level.number}, {points} points
        </p>
        <p className="mt-3 leading-7 text-amber-950">
          {level.next ? `${level.next.pointsLeft} more points to become a ${level.next.name.toLowerCase()}.` : "That's the top level. Well played."}
          {streak > 0 && ` You've learned ${streak} ${streak === 1 ? "day" : "days"} in a row.`}
        </p>
      </div>
    </section>
  )
}
