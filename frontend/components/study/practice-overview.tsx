"use client"

import Link from "next/link"
import { localDayKey } from "@/lib/progress"
import { CARDS, DECKS } from "@/lib/study/cards"
import { dueCards, weakTopics } from "@/lib/study/session"
import { useProgress } from "@/lib/use-progress"

const MAX_WEAK = 5

/** What's due, where you're weak, and the decks. Reads only this browser's progress. */
export function PracticeOverview() {
  const progress = useProgress()
  const states = progress?.cards ?? {}
  const today = localDayKey()
  const due = dueCards(states, today).length
  const weak = weakTopics(states).slice(0, MAX_WEAK)
  const seen = Object.keys(states).length

  return (
    <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
      <section className="flex flex-col rounded-3xl bg-bottle-800 p-6 text-white sm:p-8">
        <h2 className="text-3xl">{due > 0 ? `${due} ${due === 1 ? "card is" : "cards are"} due` : seen > 0 ? "You're up to date" : "Start your first review"}</h2>
        <p className="mb-6 mt-2 max-w-md leading-7 text-bottle-100">
          {due > 0
            ? "A couple of minutes keeps them fresh."
            : seen > 0
              ? "Nothing is due today. You can still learn a few new cards."
              : "Six new cards to begin. The ones you know come back less and less often."}
        </p>
        <Link href="/practice/review" className="mt-auto self-start rounded-full bg-white px-6 py-3 font-semibold text-bottle-900 hover:bg-bottle-100">
          {due > 0 ? "Review now" : "Learn new cards"}
        </Link>
      </section>

      {weak.length > 0 && (
      <section className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
        <h2 className="text-2xl text-ink">Your weak spots</h2>
          <ul className="mt-3 divide-y divide-ink/10">
            {weak.map((t) => (
              <li key={t.topic} className="flex items-center justify-between gap-3 py-3">
                <span>
                  <Link href={t.href} className="font-semibold text-ink hover:underline">
                    {t.topic}
                  </Link>
                  <span className="block text-sm text-ink/65">
                    {t.right} of {t.total} right
                  </span>
                </span>
                <Link
                  href={`/practice/review?topic=${encodeURIComponent(t.topic)}`}
                  aria-label={`Practise ${t.topic}`}
                  className="rounded-full border border-ink/25 px-4 py-1.5 text-sm font-semibold text-ink hover:border-ink/50"
                >
                  Practise
                </Link>
              </li>
            ))}
          </ul>
      </section>
      )}

      <section className={weak.length > 0 ? "lg:col-span-2" : ""}>
        <h2 className="sr-only">Pick a deck</h2>
        <ul className={`grid grid-cols-2 gap-3 ${weak.length > 0 ? "lg:grid-cols-4" : ""}`}>
          {DECKS.map((d) => {
            const cards = CARDS.filter((c) => c.deck === d.id)
            const started = cards.filter((c) => states[c.id]).length
            return (
              <li key={d.id}>
                <Link href={`/practice/review?deck=${d.id}`} title={d.about} className="group flex h-full flex-col justify-between gap-3 rounded-2xl border border-ink/10 bg-white p-4 hover:border-ink/40">
                  <span className="font-semibold leading-snug text-ink group-hover:underline">{d.title}</span>
                  <span className="text-sm tabular-nums text-ink/65">
                    {started} of {cards.length} cards
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
