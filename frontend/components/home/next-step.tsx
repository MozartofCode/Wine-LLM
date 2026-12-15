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
    <section aria-labelledby="next-title" className="border-y border-ink/10 bg-white">
      <div className="container mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="next-title" className="text-2xl text-ink">
            {points > 0 ? "Pick up where you left off" : "Three ways in"}
          </h2>
          {points > 0 && level.next && (
            <p className="text-ink/70">
              {level.name}, {level.next.pointsLeft} points to {level.next.name.toLowerCase()}
            </p>
          )}
        </div>
        <ul className="mt-5 grid gap-3 sm:grid-cols-3 sm:gap-5">
          {[learn, play, taste].map((s, i) => (
            <li key={s.href}>
              <Link
                href={s.href}
                className={`group flex h-full min-h-28 flex-col justify-between rounded-3xl p-5 ${["bg-bottle-100 text-bottle-900", "bg-rose-100 text-rose-900", "bg-amber-100 text-amber-900"][i]}`}
              >
                <span className="font-display text-xl leading-snug underline-offset-4 group-hover:underline">{s.title}</span>
                <span className="mt-3">{s.about}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
