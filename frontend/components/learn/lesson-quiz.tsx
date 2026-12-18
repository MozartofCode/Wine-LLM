"use client"

import { useEffect, useRef, useState } from "react"
import { Check, RotateCcw, Stamp, X } from "lucide-react"
import { FlightStatus } from "@/components/flight/flight-status"
import { Glass } from "@/components/glass"
import { POINTS } from "@/lib/rewards"
import { SavePrompt } from "@/components/profile/save-prompt"
import type { QuizQuestion } from "@/content/learn/types"
import { addStamp, loadProgress, markDailyActivity, reviewCard } from "@/lib/progress"
import { pourFlight } from "@/lib/flight"
import { shuffleOptions } from "@/lib/shuffle"
import { questionCardId } from "@/lib/study/cards"
import { useProgress } from "@/lib/use-progress"

const PASS = 2

/** One question at a time, so the check feels quick rather than like a form. */
export function LessonQuiz({ questions, stampId }: { questions: QuizQuestion[]; stampId: string }) {
  const progress = useProgress()
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [attempt, setAttempt] = useState(0)
  const [current, setCurrent] = useState(0)
  const [finished, setFinished] = useState(false)
  const alreadyEarned = progress?.stamps.includes(stampId) ?? false
  const done = Object.keys(answers).length === questions.length
  const score = questions.filter((q, i) => answers[i] === q.options[q.answer]).length
  const showSummary = finished && done
  const isLast = current === questions.length - 1

  function answer(qi: number, option: string) {
    if (answers[qi] != null) return
    setAnswers({ ...answers, [qi]: option })
    // The first try decides when this question comes back in Practice.
    const question = questions[qi]
    if (attempt === 0) reviewCard(questionCardId(stampId, question.q), option === question.options[question.answer] ? "good" : "again")
  }

  function retry() {
    setAnswers({})
    setAttempt((a) => a + 1)
    setCurrent(0)
    setFinished(false)
  }

  // Award the stamp once every question is answered with enough right.
  const newlyEarned = useRef(false)
  useEffect(() => {
    if (done && score >= PASS) {
      if (!loadProgress().stamps.includes(stampId)) newlyEarned.current = true
      addStamp(stampId)
      markDailyActivity()
      pourFlight("lesson")
    }
  }, [done, score, stampId])

  const q = questions[current]
  const picked = answers[current]

  return (
    <section className="rounded-3xl border border-rose-100 bg-white p-5 shadow-sm sm:p-7" aria-labelledby="quiz-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="quiz-title" className="text-lg font-bold text-ink">
          Quick check
        </h2>
        {alreadyEarned ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <Stamp className="h-3.5 w-3.5" /> Completed
          </span>
        ) : (
          <div className="flex gap-1.5" aria-label={`Question ${current + 1} of ${questions.length}`}>
            {questions.map((qq, i) => (
              <span
                key={qq.q}
                className={`h-2 w-6 rounded-full ${
                  answers[i] == null ? (i === current ? "bg-rose-300" : "bg-rose-100") : answers[i] === qq.options[qq.answer] ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {showSummary ? (
        <div aria-live="polite" className="mt-5">
          {score >= PASS ? (
            <>
              <div className="mb-4 flex items-center gap-4">
                <span className="duration-500 animate-in zoom-in-50">
                  <Glass color="#7A1836" className="h-14 w-14" />
                </span>
                <p>
                  <span className="block font-display text-2xl text-ink">Lesson complete</span>
                  <span className="text-ink/70">
                    {score} of {questions.length} right{newlyEarned.current ? `, ${POINTS.lesson} points` : ""}
                    {score < questions.length && ". The one you missed comes back in your review cards"}
                  </span>
                </p>
              </div>
              <FlightStatus here="lesson" />
            </>
          ) : (
            <div className="rounded-2xl bg-amber-50 p-5 text-amber-950">
              <p className="font-display text-2xl">
                {score} of {questions.length}
              </p>
              <p className="mt-1">Get {PASS} right to complete the lesson. Have another look and try again.</p>
            </div>
          )}
          <button type="button" onClick={retry} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink/70 underline hover:text-ink">
            <RotateCcw className="h-3.5 w-3.5" /> Try the check again
          </button>
        </div>
      ) : (
        <div className="mt-5">
          <p className="text-xs font-semibold text-rose-500">
            Question {current + 1} of {questions.length}
          </p>
          <p className="mt-1 text-lg font-semibold leading-snug text-ink">{q.q}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {shuffleOptions(q.options, `${q.q}${attempt || ""}`).map((opt) => {
              const isPicked = picked === opt
              const isRight = opt === q.options[q.answer]
              const revealed = picked != null
              const cls = !revealed
                ? "border-rose-200 bg-white text-rose-900 hover:border-rose-400 hover:bg-rose-50"
                : isRight
                  ? "border-emerald-400 bg-emerald-50 text-emerald-900"
                  : isPicked
                    ? "border-rose-400 bg-rose-50 text-rose-900"
                    : "border-rose-100 bg-white text-rose-300"
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={revealed}
                  onClick={() => answer(current, opt)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${cls}`}
                >
                  {opt}
                  {revealed && isRight && <Check className="h-4 w-4 shrink-0" />}
                  {revealed && isPicked && !isRight && <X className="h-4 w-4 shrink-0" />}
                </button>
              )
            })}
          </div>
          {picked != null && (
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" aria-live="polite">
              <p className="text-sm leading-6 text-gray-600">{q.why}</p>
              <button
                type="button"
                onClick={() => (isLast ? setFinished(true) : setCurrent((c) => c + 1))}
                className="shrink-0 self-start rounded-full bg-rose-800 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-900"
              >
                {isLast ? "See my score" : "Next question"}
              </button>
            </div>
          )}
        </div>
      )}
      {showSummary && score >= PASS && <SavePrompt />}
    </section>
  )
}
