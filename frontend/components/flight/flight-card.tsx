"use client"

import Link from "next/link"
import { Check } from "lucide-react"
import { WeekStrip } from "@/components/flight/week-strip"
import { Glass } from "@/components/glass"
import { flightView } from "@/lib/flight"
import { levelFor, pointsFor } from "@/lib/rewards"
import { useProgress } from "@/lib/use-progress"
import { withDefaults } from "@/lib/progress"

const BLANK = withDefaults(null)

/** Today's three small things. The one to do next is the button. */
export function FlightCard() {
  const progress = useProgress()
  const p = progress ?? BLANK
  const flight = flightView(p)
  const points = pointsFor(p)
  const level = levelFor(points)
  const started = p.stamps.length > 0 || p.daysPlayed.length > 0

  return (
    <section aria-labelledby="flight-title" className="rounded-[2rem] bg-bottle-900 p-5 text-white sm:p-7">
      <WeekStrip onDark />

      <div className="mt-6 flex items-baseline justify-between gap-4 border-t border-white/15 pt-6">
        <h2 id="flight-title" className="text-2xl sm:text-3xl">
          Today&apos;s flight
        </h2>
        <p className="text-bottle-100" aria-live="polite">
          {flight.done} of 3
        </p>
      </div>

      <ol className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-2">
        {flight.parts.map((part) => {
          const isNext = flight.next?.id === part.id
          return (
            <li key={part.id}>
              <Link
                href={part.href}
                className={`flex items-center gap-4 rounded-2xl px-4 py-3 ${isNext ? "bg-white text-ink" : "bg-white/[0.07] text-white hover:bg-white/[0.12]"}`}
              >
                <Glass color={part.color} empty={!part.done} className="h-11 w-11" />
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm ${isNext ? "text-ink/65" : "text-bottle-100"}`}>
                    {part.label}: {part.about.toLowerCase()}
                  </span>
                  <span className={`line-clamp-2 font-display text-lg leading-snug ${part.done ? "opacity-70" : ""}`}>{part.title}</span>
                </span>
                {part.done ? (
                  <Check className="h-5 w-5 shrink-0 text-amber-200" aria-label="Done" />
                ) : (
                  isNext && <span className="shrink-0 rounded-full bg-rose-700 px-4 py-2 text-sm font-semibold text-white">{started ? "Go" : "Start"}</span>
                )}
              </Link>
            </li>
          )
        })}
      </ol>

      {flight.finished ? (
        <p className="mt-5 rounded-2xl bg-amber-100 px-4 py-3 font-medium text-amber-950">Flight finished. A new one is poured tomorrow.</p>
      ) : (
        <p className="mt-5 text-sm text-bottle-100">About ten minutes. Finish all three for 15 extra points.</p>
      )}

      <div className="mt-6 border-t border-white/15 pt-5">
        <div className="flex items-baseline justify-between gap-4 text-sm">
          <Link href="/cellar?tab=progress" className="font-semibold text-white underline-offset-4 hover:underline">
            Level {level.number}: {level.name}
          </Link>
          <span className="text-bottle-100">{level.next ? `${level.next.pointsLeft} points to go` : `${points} points`}</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-label="Progress to the next level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level.share * 100)}>
          <div className="h-full rounded-full bg-amber-200 transition-all duration-700" style={{ width: `${Math.max(level.share * 100, 3)}%` }} />
        </div>
      </div>
    </section>
  )
}
