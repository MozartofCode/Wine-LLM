"use client"

import Link from "next/link"
import { Glass } from "@/components/glass"
import { primary, secondary } from "@/lib/button-styles"
import { flightView } from "@/lib/flight"
import { currentStreak } from "@/lib/progress"
import { useProgress } from "@/lib/use-progress"

/** Shown when something is finished: how today's flight stands, and the next small thing. */
export function FlightStatus({ here }: { here?: "lesson" | "cards" | "play" }) {
  const progress = useProgress()
  if (!progress) return <div className="h-32" />
  const flight = flightView(progress)
  const streak = currentStreak(progress)
  const next = flight.parts.find((p) => !p.done && p.id !== here) ?? null

  return (
    <div className="rounded-2xl bg-bottle-900 p-5 text-white" aria-live="polite">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <ul className="flex gap-2" aria-label={`Today's flight: ${flight.done} of 3 done`}>
          {flight.parts.map((p) => (
            <li key={p.id} className="flex flex-col items-center gap-1 text-xs text-bottle-100">
              <span className={p.done ? "duration-500 animate-in zoom-in-50" : ""}>
                <Glass color={p.color} empty={!p.done} className="h-10 w-10" />
              </span>
              {p.label}
            </li>
          ))}
        </ul>
        <p className="min-w-0 flex-1 basis-40">
          <span className="block font-display text-xl leading-snug">{flight.finished ? "Today's flight is finished" : `${flight.done} of 3 poured today`}</span>
          <span className="text-sm text-bottle-100">
            {streak} {streak === 1 ? "day" : "days"} in a row
          </span>
        </p>
      </div>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        {next ? (
          <Link href={next.href} className={`${primary} text-center`}>
            Next: {next.id === "lesson" ? next.title : next.title.toLowerCase()}
          </Link>
        ) : (
          <Link href="/journey" className={primary}>
            Back to your journey
          </Link>
        )}
        {next && (
          <Link href="/journey" className={`${secondary} !border-white/30 !bg-transparent !text-white hover:!border-white`}>
            Done for now
          </Link>
        )}
      </div>
    </div>
  )
}
