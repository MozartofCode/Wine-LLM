"use client"

import { useState } from "react"
import { RatingInput } from "@/components/rating-input"
import { primary } from "@/lib/button-styles"
import { BAGS, getTheme, nextTurn, nightItems, withGuess, type Night } from "@/lib/night"
import { setNight } from "@/lib/progress"

const QUESTION = { grape: "Which grape is it?", country: "Where is it from?", price: "What did it cost?" }

/** One person at a time. The screen between turns hides what the last one chose. */
export function Guessing({ night }: { night: Night }) {
  const turn = nextTurn(night)
  const key = turn ? `${turn.bag}-${turn.guest}` : ""
  const [ready, setReady] = useState<string | null>(null)
  if (!turn) return null

  const name = night.guests[turn.guest]
  const bag = BAGS[turn.bag]

  if (ready !== key) {
    return (
      <section className="flex min-h-[60vh] flex-col items-center justify-center rounded-3xl bg-rose-900 px-6 py-14 text-center text-white">
        <p className="text-lg text-rose-100">
          Bag {bag}, {turn.bag + 1} of {night.bottles}
        </p>
        <h1 className="mt-2 text-5xl">Pass to {name}</h1>
        <p className="mt-4 max-w-sm leading-7 text-rose-100">
          {turn.guest === 0 ? `Everyone, pour a little from bag ${bag}. Look, smell and sip before you guess.` : "No peeking, and no hints from the others."}
        </p>
        <button type="button" onClick={() => setReady(key)} className="mt-8 rounded-full bg-white px-8 py-3 text-lg font-semibold text-rose-900 hover:bg-rose-100">
          I&apos;m {name}
        </button>
      </section>
    )
  }

  return <Turn key={key} night={night} bag={turn.bag} guest={turn.guest} />
}

function Turn({ night, bag, guest }: { night: Night; bag: number; guest: number }) {
  const theme = getTheme(night.theme)!
  const items = nightItems(night)
  const [answer, setAnswer] = useState<string | null>(null)
  const [rating, setRating] = useState<number | null>(null)
  const earlier = (id: string) => night.guesses.slice(0, bag).findIndex((row) => row[guest]?.answer === id)

  return (
    <section>
      <p className="text-lg text-ink/75">
        {night.guests[guest]}, bag {BAGS[bag]}
      </p>
      <h1 className="mt-1 text-4xl text-ink">{QUESTION[theme.guess]}</h1>
      <div role="group" aria-label="Your guess" className="mt-6 grid gap-3">
        {items.map((item) => {
          const on = answer === item.id
          const before = earlier(item.id)
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={on}
              onClick={() => setAnswer(item.id)}
              className={`rounded-2xl border-2 bg-white px-5 py-4 text-left transition-colors ${on ? "border-bottle-800" : "border-ink/10 hover:border-ink/40"}`}
            >
              <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span className="text-lg font-semibold text-ink">{item.label}</span>
                {before >= 0 && <span className="text-sm text-ink/65">You said this for bag {BAGS[before]}</span>}
              </span>
              {item.clue && <span className="block text-ink/70">{item.clue}</span>}
            </button>
          )
        })}
      </div>
      <div className="mt-8">
        <RatingInput value={rating} onChange={setRating} label="How much do you like it?" />
      </div>
      <button type="button" disabled={!answer || !rating} onClick={() => setNight(withGuess(night, bag, guest, { answer: answer!, rating: rating! }))} className={`${primary} mt-6`}>
        {!answer ? "Pick a guess" : !rating ? "Rate it too" : "Lock it in"}
      </button>
    </section>
  )
}
