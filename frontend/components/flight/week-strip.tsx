"use client"

import { weekOf } from "@/lib/flight"
import { currentStreak } from "@/lib/progress"
import { useProgress } from "@/lib/use-progress"

const NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

/** The streak as a row of grapes: one ripens for each day you learn. */
export function WeekStrip({ onDark = false }: { onDark?: boolean }) {
  const progress = useProgress()
  const streak = progress ? currentStreak(progress) : 0
  const week = weekOf(progress?.daysPlayed ?? [])
  const playedToday = week.some((d) => d.isToday && d.played)

  return (
    <div className="flex items-center justify-between gap-4">
      <p className={`whitespace-nowrap ${onDark ? "text-bottle-100" : "text-ink/75"}`}>
        <span className={`font-display text-3xl ${onDark ? "text-white" : "text-ink"}`}>{streak}</span>{" "}
        {streak === 1 ? "day" : "days"} in a row
        {streak > 0 && !playedToday && <span className={`block text-sm ${onDark ? "text-amber-200" : "text-amber-800"}`}>Learn today to keep it</span>}
      </p>
      <ol className="flex gap-1 sm:gap-1.5" aria-label="This week">
        {week.map((d, i) => (
          <li key={d.key} className="flex flex-col items-center gap-1" aria-label={`${NAMES[i]}: ${d.played ? "learned" : d.ahead ? "to come" : d.isToday ? "not yet" : "missed"}`}>
            <span
              aria-hidden
              className={`block h-5 w-5 rounded-full sm:h-6 sm:w-6 border-2 transition-colors duration-500 ${
                d.played
                  ? "border-rose-700 bg-rose-700"
                  : d.isToday
                    ? `border-dashed ${onDark ? "border-amber-200" : "border-rose-700"}`
                    : onDark
                      ? "border-white/20"
                      : "border-ink/15"
              }`}
            />
            <span aria-hidden className={`text-xs ${d.isToday ? "font-bold" : ""} ${onDark ? "text-bottle-100" : "text-ink/60"}`}>
              {d.letter}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
