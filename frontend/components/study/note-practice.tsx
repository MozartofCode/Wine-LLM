"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Glass, STYLE_COLORS, grapeColor } from "@/components/glass"
import type { Grape } from "@/content/learn/grapes"
import { track } from "@/lib/analytics"
import { API_URL } from "@/lib/api"
import { loadProgress, markDailyActivity, reviewCard } from "@/lib/progress"
import { pourFlight } from "@/lib/flight"
import { LEVELS, grapeName, level, lookalikes, pickGrape, traitsFor, type Level, type Trait } from "@/lib/study/notes"
import type { BlindPuzzle } from "@/lib/types"

interface Round {
  grape: Grape
  puzzle: BlindPuzzle & { title: string }
}

export function NotePractice() {
  const [round, setRound] = useState<Round | null>(null)
  const [failed, setFailed] = useState(false)
  const [reading, setReading] = useState<Partial<Record<Trait, Level>>>({})
  const [guess, setGuess] = useState<Grape | null>(null)
  const [score, setScore] = useState({ right: 0, total: 0 })

  const load = useCallback(async (last: string | null) => {
    setRound(null)
    setFailed(false)
    setReading({})
    setGuess(null)
    try {
      const grape = pickGrape(loadProgress().cards, last)
      const res = await fetch(`${API_URL}/api/practice/note?grape=${encodeURIComponent(grape.variety)}`)
      if (!res.ok) throw new Error()
      setRound({ grape, puzzle: await res.json() })
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    load(null)
  }, [load])

  if (failed) {
    return (
      <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-9">
        <p className="text-lg text-ink">The tasting notes didn&apos;t load.</p>
        <button type="button" onClick={() => load(null)} className="mt-4 rounded-lg bg-rose-700 px-5 py-3 font-semibold text-white hover:bg-rose-800">
          Try again
        </button>
      </div>
    )
  }
  if (!round) return <div className="h-96 animate-pulse rounded-3xl bg-white" />

  const { grape, puzzle } = round
  const traits = traitsFor(grape.color)
  const ready = traits.every((t) => reading[t])
  const right = guess === grape

  function answer(g: Grape) {
    setGuess(g)
    setScore((s) => ({ right: s.right + (g === grape ? 1 : 0), total: s.total + 1 }))
    reviewCard(`grape:${grape.slug}:aromas`, g === grape ? "good" : "again")
    markDailyActivity()
    pourFlight("play")
    track("note_practice_answered", { correct: g === grape })
  }

  return (
    <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-9">
      <div className="flex items-center justify-between gap-4 text-sm text-ink/65">
        <span className="flex items-center gap-2.5">
          <Glass color={guess ? grapeColor(grape.slug) : STYLE_COLORS[grape.color]} className="h-9 w-9" />A {grape.color} wine
        </span>
        {score.total > 0 && (
          <span>
            {score.right} of {score.total} right
          </span>
        )}
      </div>
      <blockquote className="mt-5 text-xl leading-9 text-ink">{puzzle.note}</blockquote>

      <fieldset className="mt-8 border-t border-ink/10 pt-6" disabled={guess != null}>
        <legend className="sr-only">What does the note say about structure?</legend>
        <h2 className="text-xl text-ink">First, how is it built?</h2>
        <p className="mt-1 text-ink/70">Look for words like crisp, grippy, rich or light. One line can&apos;t say everything, so go with your hunch for the rest.</p>
        <div className="mt-4 space-y-3">
          {traits.map((t) => (
            <div key={t} className="grid grid-cols-[5.5rem_1fr] items-center gap-3">
              <span className="font-medium capitalize text-ink">{t}</span>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t}>
                {LEVELS.map((l) => {
                  const chosen = reading[t] === l
                  const typical = guess != null && level(grape.profile[t]) === l
                  return (
                    <button
                      key={l}
                      type="button"
                      role="radio"
                      aria-checked={chosen}
                      onClick={() => setReading((r) => ({ ...r, [t]: l }))}
                      className={`rounded-lg border px-2 py-2.5 text-sm font-medium ${
                        chosen ? "border-ink bg-ink text-white" : "border-ink/25 text-ink enabled:hover:border-ink/60"
                      } ${typical ? "ring-2 ring-bottle-600 ring-offset-2" : ""}`}
                    >
                      {l}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        {guess != null && (
          <p className="mt-4 text-sm text-ink/70">
            Ringed in green: what {grapeName(grape)} is usually like. This bottle can differ, so treat it as a guide.
          </p>
        )}
      </fieldset>

      <div className="mt-8 border-t border-ink/10 pt-6">
        <h2 className="text-xl text-ink">Then, which grape?</h2>
        {!ready && <p className="mt-1 text-ink/70">Judge the structure first. It narrows things down.</p>}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {lookalikes(grape).map((g) => (
            <button
              key={g.slug}
              type="button"
              disabled={!ready || guess != null}
              onClick={() => answer(g)}
              className={`rounded-lg border px-4 py-3.5 text-left font-medium ${
                guess == null
                  ? "border-ink/25 enabled:hover:border-ink/60 enabled:hover:bg-paper disabled:text-ink/40"
                  : g === grape
                    ? "border-bottle-600 bg-bottle-100 text-bottle-900"
                    : g === guess
                      ? "border-rose-400 bg-rose-50 text-rose-900"
                      : "border-ink/10 text-ink/40"
              }`}
            >
              {grapeName(g)}
            </button>
          ))}
        </div>
      </div>

      {guess && (
        <div className="mt-8 border-t border-ink/10 pt-6" aria-live="polite">
          <h2 className="text-2xl text-ink">{right ? `Yes, ${grapeName(grape)}` : `It was ${grapeName(grape)}`}</h2>
          <p className="mt-2 max-w-prose leading-7 text-ink/75">
            Typical aromas: {grape.aromas.join(", ")}.{!right && ` ${grapeName(guess)} leans towards ${guess.aromas.slice(0, 3).join(", ")}.`}
          </p>
          <p className="mt-2 leading-7 text-ink/75">
            The wine was{" "}
            <Link href={`/wine/${puzzle.wine_id}`} className="font-semibold text-rose-700 underline underline-offset-4">
              {puzzle.title}
            </Link>
            .
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={() => load(grape.slug)} className="rounded-lg bg-rose-700 px-6 py-3 font-semibold text-white hover:bg-rose-800">
              Next note
            </button>
            <Link href={`/learn/grapes/${grape.slug}`} className="rounded-lg border border-ink/25 px-6 py-3 font-semibold text-ink hover:border-ink/50">
              Open the {grapeName(grape)} lesson
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
