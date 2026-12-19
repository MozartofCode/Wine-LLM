"use client"

import Link from "next/link"
import { Glass } from "@/components/glass"
import { flightView } from "@/lib/flight"
import { withDefaults } from "@/lib/progress"
import { useProgress } from "@/lib/use-progress"

const BLANK = withDefaults(null)

/** Today's three small things, in one line. The lesson itself starts from the road below. */
export function Today() {
  const progress = useProgress()
  const flight = flightView(progress ?? BLANK)
  const next = flight.next

  return (
    <section aria-label="Today" className="flex items-center gap-4 rounded-2xl border border-ink/10 bg-white px-4 py-3">
      <ol className="flex gap-1.5" aria-label={`Today: ${flight.done} of 3 done`}>
        {flight.parts.map((part) => (
          <li key={part.id}>
            <Link href={part.href} aria-label={`${part.label}: ${part.done ? "done" : "to do"}`} className="block rounded-full hover:opacity-80">
              <Glass color={part.color} empty={!part.done} className="h-9 w-9" />
            </Link>
          </li>
        ))}
      </ol>
      <p className="min-w-0 flex-1 text-sm leading-snug text-ink/70">
        <span className="block font-semibold text-ink">{flight.finished ? "Done for today" : `Today: ${flight.done} of 3`}</span>
        {flight.finished ? "See you tomorrow" : "A lesson, 5 cards, a game"}
      </p>
      {next && next.id !== "lesson" && (
        <Link href={next.href} className="shrink-0 rounded-full bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800">
          {next.id === "cards" ? "Review cards" : "Play"}
        </Link>
      )}
    </section>
  )
}
