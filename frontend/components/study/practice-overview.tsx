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
        <p className="mb-8 mt-2 max-w-md leading-7 text-bottle-100">
          {due > 0
            ? "Go through them now, while they're still on the tip of your tongue."
            : seen > 0
              ? "Nothing is due today. You can still learn a few new cards."
              : "Six new cards to begin. Each one you know comes back after a longer gap: 1 day, 3, 7, 16, 35, then 90."}
        </p>
        <Link href="/practice/review" className="mt-auto self-start rounded-full bg-white px-6 py-3 font-semibold text-bottle-900 hover:bg-bottle-100">
          {due > 0 ? "Review now" : "Learn new cards"}
        </Link>
      </section>

      <section className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
        <h2 className="text-2xl text-ink">Your weak spots</h2>
        {weak.length === 0 ? (
          <p className="mt-2 leading-7 text-ink/70">
            {seen > 0
              ? "None so far. Topics you get wrong more than one time in five will show up here."
              : "Answer some cards or a lesson check, and the topics you miss most will show up here."}
          </p>
        ) : (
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
        )}
      </section>

      <section className="lg:col-span-2">
        <h2 className="mt-6 text-2xl text-ink">Pick a deck</h2>
        <ul className="mt-3 grid border-t border-ink/10 sm:grid-cols-2 sm:gap-x-10">
          {DECKS.map((d) => {
            const cards = CARDS.filter((c) => c.deck === d.id)
            const started = cards.filter((c) => states[c.id]).length
            return (
              <li key={d.id} className="border-b border-ink/10">
                <Link href={`/practice/review?deck=${d.id}`} className="group flex items-start justify-between gap-4 py-4">
                  <span>
                    <span className="font-semibold text-ink group-hover:text-rose-700 group-hover:underline">{d.title}</span>
                    <span className="block text-ink/70">{d.about}</span>
                  </span>
                  <span className="shrink-0 text-sm tabular-nums text-ink/65">
                    {started}/{cards.length}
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
