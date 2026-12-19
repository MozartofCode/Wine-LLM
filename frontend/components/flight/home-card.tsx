"use client"

import Link from "next/link"
import { Glass } from "@/components/glass"
import { primary } from "@/lib/button-styles"
import { flightView } from "@/lib/flight"
import { withDefaults } from "@/lib/progress"
import { PATH } from "@/lib/study/path"
import { useProgress } from "@/lib/use-progress"

const BLANK = withDefaults(null)
const STEPS = PATH.flatMap((s) => s.steps)

/** The whole home page: where you are, and one button to go on. */
export function HomeCard() {
  const progress = useProgress()
  const p = progress ?? BLANK
  const flight = flightView(p)
  const done = STEPS.filter((l) => p.stamps.includes(l.stampId)).length
  const started = done > 0 || p.daysPlayed.length > 0
  const next = flight.next

  return (
    <section aria-label="Your journey" className="rounded-[2rem] border border-ink/10 bg-white p-6 text-center sm:p-8">
      <Glass color="#7A1836" className="mx-auto h-16 w-16" />
      <p className="mt-4 text-ink/65">{flight.finished ? "Today" : next?.id === "lesson" ? (started ? "Up next" : "Your first lesson") : "Next today"}</p>
      <h2 className="mt-1 text-2xl leading-snug text-ink">{flight.finished ? "Done for today" : next?.id === "play" ? `Game: ${next.title}` : next?.title}</h2>

      <div className="mx-auto mt-5 max-w-64">
        <div className="h-2 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-label="Lessons finished" aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={done}>
          <div className="h-full rounded-full bg-rose-700 transition-all duration-700" style={{ width: `${(done / STEPS.length) * 100}%` }} />
        </div>
        <p className="mt-2 text-sm text-ink/65">
          {done} of {STEPS.length} lessons
        </p>
      </div>

      <Link href="/journey" className={`${primary} mt-6 w-full !py-4 text-lg`}>
        {flight.finished ? "See your journey" : started ? "Continue" : "Start"}
      </Link>
    </section>
  )
}
