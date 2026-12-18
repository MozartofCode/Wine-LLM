"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Check, X } from "lucide-react"
import { FlightStatus } from "@/components/flight/flight-status"
import { track } from "@/lib/analytics"
import { FLIGHT_CARDS, loadProgress, localDayKey, markDailyActivity, reviewCard } from "@/lib/progress"
import { pourFlight } from "@/lib/flight"
import { shuffleOptions } from "@/lib/shuffle"
import { CARDS, DECKS, type StudyCard } from "@/lib/study/cards"
import { buildSession, dueCards } from "@/lib/study/session"
import { addDays, type Grade } from "@/lib/study/srs"

interface Session {
  queue: StudyCard[]
  /** Cards missed at least once, shown at the end. */
  missed: StudyCard[]
  done: number
  total: number
}

function start(deck: string | null, topic: string | null, short = false): Session {
  const p = loadProgress()
  const queue = buildSession(p.cards, p.stamps, localDayKey(), {
    deck: DECKS.find((d) => d.id === deck)?.id,
    topic: CARDS.some((c) => c.topic === topic) ? topic! : undefined,
  })
  if (short) queue.length = Math.min(queue.length, FLIGHT_CARDS)
  return { queue, missed: [], done: 0, total: queue.length }
}

export function ReviewSession() {
  const params = useSearchParams()
  const deck = params.get("deck")
  const topic = params.get("topic")
  const short = params.get("flight") === "1"
  const [session, setSession] = useState<Session | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    setSession(start(deck, topic, short))
    setPicked(null)
    setRevealed(false)
  }, [deck, topic, short])

  const card = session?.queue[0]

  const next = useCallback(
    (grade: Grade) => {
      if (!card || !session) return
      reviewCard(card.id, grade)
      pourFlight("cards")
      const wrong = grade === "again"
      const rest = session.queue.slice(1)
      // A missed card comes round again before the session ends.
      const queue = wrong ? [...rest, card] : rest
      const missed = wrong && !session.missed.includes(card) ? [...session.missed, card] : session.missed
      if (queue.length === 0) {
        markDailyActivity()
        track("review_completed", { cards: session.total, missed: missed.length })
      }
      setSession({
        queue,
        missed,
        done: session.done + (wrong ? 0 : 1),
        total: session.total,
      })
      setPicked(null)
      setRevealed(false)
    },
    [card, session],
  )

  // Keyboard: space turns the card, 1-3 grade it, 1-4 pick an option.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!card || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("a, button, input")) return
      const n = Number(e.key)
      if (card.question && picked == null && n >= 1 && n <= card.question.options.length) {
        setPicked(shuffleOptions(card.question.options, card.question.q)[n - 1])
      } else if (card.question && picked != null && e.key === "Enter") {
        next(picked === card.answer ? "good" : "again")
      } else if (!card.question && !revealed && e.key === " ") {
        e.preventDefault()
        setRevealed(true)
      } else if (!card.question && revealed && n >= 1 && n <= 3) {
        next((["again", "good", "easy"] as const)[n - 1])
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [card, picked, revealed, next])

  if (!session) return <div className="h-80 animate-pulse rounded-3xl bg-white" />
  if (!card) return <Finished session={session} onMore={() => setSession(start(deck, topic))} />

  return (
    <>
      <div className="mb-4">
        <div
          className="h-1.5 overflow-hidden rounded-full bg-ink/10"
          role="progressbar"
          aria-label="Session progress"
          aria-valuenow={session.done}
          aria-valuemin={0}
          aria-valuemax={session.total}
        >
          <div className="h-full bg-bottle-600 transition-all" style={{ width: `${(session.done / session.total) * 100}%` }} />
        </div>
        <p className="mt-2 flex justify-between text-sm text-ink/65">
          <span>{card.topic}</span>
          <span>{session.total - session.done} left</span>
        </p>
      </div>

      <div key={`${card.id}:${session.queue.length}`} className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-9">
        <h2 className="text-2xl leading-snug text-ink sm:text-3xl">{card.prompt}</h2>
        {card.question ? (
          <Choices card={card} picked={picked} onPick={setPicked} onNext={next} />
        ) : revealed ? (
          <div className="mt-6 border-t border-ink/10 pt-6" aria-live="polite">
            <p className="text-lg leading-8 text-ink">{card.answer}</p>
            {card.detail && <p className="mt-2 leading-7 text-ink/70">{card.detail}</p>}
            <p className="mb-3 mt-8 text-sm text-ink/65">How well did you know it?</p>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <GradeButton label="Missed it" hint="again today" onClick={() => next("again")} className="border-rose-300 text-rose-800 hover:bg-rose-50" />
              <GradeButton label="Got it" hint="later" onClick={() => next("good")} className="border-bottle-600 bg-bottle-600 text-white hover:bg-bottle-800" />
              <GradeButton label="Easy" hint="much later" onClick={() => next("easy")} className="border-ink/25 text-ink hover:bg-paper" />
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="mt-10 w-full rounded-lg bg-rose-700 px-6 py-3.5 text-base font-semibold text-white hover:bg-rose-800 sm:w-auto"
          >
            Show the answer
          </button>
        )}
      </div>
    </>
  )
}

function GradeButton({ label, hint, onClick, className }: { label: string; hint: string; onClick: () => void; className: string }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-lg border px-2 py-3 font-semibold ${className}`}>
      {label}
      <span className="block text-xs font-normal opacity-80">{hint}</span>
    </button>
  )
}

function Choices({ card, picked, onPick, onNext }: { card: StudyCard; picked: string | null; onPick: (o: string) => void; onNext: (g: Grade) => void }) {
  const options = shuffleOptions(card.question!.options, card.question!.q)
  const right = picked === card.answer

  return (
    <>
      <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
        {options.map((o) => {
          const shown = picked != null && (o === card.answer || o === picked)
          const cls =
            picked == null
              ? "border-ink/25 hover:border-ink/60 hover:bg-paper"
              : o === card.answer
                ? "border-bottle-600 bg-bottle-100 text-bottle-900"
                : o === picked
                  ? "border-rose-400 bg-rose-50 text-rose-900"
                  : "border-ink/10 text-ink/40"
          return (
            <button
              key={o}
              type="button"
              disabled={picked != null}
              onClick={() => onPick(o)}
              className={`flex items-center justify-between gap-2 rounded-lg border px-4 py-3.5 text-left font-medium ${cls}`}
            >
              {o}
              {shown && (o === card.answer ? <Check className="h-4 w-4 shrink-0" aria-label="Right answer" /> : <X className="h-4 w-4 shrink-0" aria-label="Your answer" />)}
            </button>
          )
        })}
      </div>
      {picked != null && (
        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between" aria-live="polite">
          <p className="max-w-prose leading-7 text-ink/75">
            <span className="font-semibold text-ink">{right ? "Right." : "Not quite."}</span> {card.detail}
          </p>
          <button
            type="button"
            autoFocus
            onClick={() => onNext(right ? "good" : "again")}
            className="shrink-0 self-start rounded-lg bg-rose-700 px-6 py-3 font-semibold text-white hover:bg-rose-800 sm:self-auto"
          >
            Next card
          </button>
        </div>
      )}
    </>
  )
}

function Finished({ session, onMore }: { session: Session; onMore: () => void }) {
  const p = loadProgress()
  const today = localDayKey()
  const tomorrow = dueCards(p.cards, addDays(today, 1)).length
  const canContinue = buildSession(p.cards, p.stamps, today).length > 0

  return (
    <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-9">
      <h2 className="text-3xl text-ink">{session.total === 0 ? "Nothing to review here right now" : "Done for now"}</h2>
      <p className="mt-3 max-w-prose leading-7 text-ink/75">
        {session.total > 0 && `You went through ${session.total} ${session.total === 1 ? "card" : "cards"} and knew ${session.total - session.missed.length} first time. `}
        {tomorrow > 0 ? `${tomorrow} ${tomorrow === 1 ? "card comes" : "cards come"} back tomorrow.` : "You're up to date."}
      </p>

      {session.missed.length > 0 && (
        <>
          <p className="mt-6 font-semibold text-ink">Worth another read</p>
          <ul className="mt-2 divide-y divide-ink/10 border-y border-ink/10">
            {session.missed.map((c) => (
              <li key={c.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-6">
                <span className="text-ink/80">{c.prompt}</span>
                <Link href={c.href} className="shrink-0 font-semibold text-rose-700 underline underline-offset-4 hover:text-rose-900">
                  {c.deck === "words" ? "Glossary" : "Open the lesson"}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-8">
        <FlightStatus here="cards" />
      </div>
      {canContinue && session.total > 0 && (
        <button type="button" onClick={onMore} className="mt-5 font-medium text-rose-700 underline underline-offset-4 hover:text-rose-900">
          Do another round of cards
        </button>
      )}
    </div>
  )
}
