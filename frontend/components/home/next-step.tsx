"use client"

import Link from "next/link"
import { localDayKey } from "@/lib/progress"
import { levelFor, pointsFor } from "@/lib/rewards"
import { nextLesson } from "@/lib/study/next-lesson"
import { dueCards } from "@/lib/study/session"
import { useProgress } from "@/lib/use-progress"

interface Step {
  href: string
  title: string
  about: string
}

/** Today's three small things, chosen from what this browser knows. The first is the one to do. */
export function NextSteps() {
  const progress = useProgress()
  const lesson = nextLesson(progress?.stamps ?? [])
  const due = progress ? dueCards(progress.cards, localDayKey()).length : 0
  const toTry = progress?.saved.length ?? 0
  const points = progress ? pointsFor(progress) : 0
  const level = levelFor(points)

  const learn: Step = lesson
    ? { href: lesson.href, title: lesson.title, about: `${progress?.stamps.length ? "Your next lesson" : "Your first lesson"}${lesson.minutes ? `, ${lesson.minutes} minutes` : ""}` }
    : { href: "/cellar?tab=progress", title: "You finished the course", about: "See your certificates and badges" }
  const play: Step =
    due > 0
      ? { href: "/practice/review", title: `Review ${due} ${due === 1 ? "card" : "cards"}`, about: "Before you forget them" }
      : { href: "/play/blind", title: "Guess today's grape", about: "One line from a critic, five tries" }
  const taste: Step =
    toTry > 0
      ? { href: "/cellar", title: `${toTry} ${toTry === 1 ? "wine" : "wines"} to try`, about: "Waiting in your cellar" }
      : { href: "/taste", title: "Taste with the guide", about: "When you have a glass in hand" }

  return (
    <section aria-labelledby="next-title">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="next-title" className="font-sans text-base font-semibold text-ink">
          {points > 0 ? "Pick up where you left off" : "Start here"}
        </h2>
        {points > 0 && level.next && (
          <p className="text-sm text-ink/70">
            {level.next.pointsLeft} points to {level.next.name.toLowerCase()}
          </p>
        )}
      </div>
      <ul className="mt-3 grid gap-2.5">
        {[learn, play, taste].map((s, i) => (
          <li key={s.href}>
            <Link
              href={s.href}
              className={`group flex items-center gap-4 rounded-2xl px-5 py-4 ${
                i === 0 ? "bg-rose-700 text-white hover:bg-rose-800" : "border border-ink/10 bg-white text-ink hover:border-ink/40"
              }`}
            >
              <span className="min-w-0 flex-1">
                <span className={`block text-sm ${i === 0 ? "text-rose-100" : "text-ink/65"}`}>{s.about}</span>
                <span className="font-display text-lg leading-snug">{s.title}</span>
              </span>
              <span className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold ${i === 0 ? "bg-white text-rose-800" : "bg-paper text-ink"}`}>
                {["Learn", "Play", "Taste"][i]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
