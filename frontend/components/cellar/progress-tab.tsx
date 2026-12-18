"use client"

import Link from "next/link"
import { Badges } from "@/components/play/badges"
import { LevelCard } from "@/components/play/level-card"
import { TrackProgressBar } from "@/components/learn/track-progress"
import { TRACKS, trackHref, trackStampIds } from "@/content/learn"
import type { Progress } from "@/lib/progress"
import { POINTS } from "@/lib/rewards"

const GAMES: [id: string, href: string, label: string][] = [
  ["higher-lower", "/play/higher-lower", "Higher or Lower, longest run"],
  ["grape-match", "/play/grape-match", "Grape Match, best of 20"],
  ["map-drop", "/play/map-drop", "Map Drop, best of 10"],
]

export function ProgressTab({ progress }: { progress: Progress }) {
  const blind = Object.values(progress.blind).filter((b) => b.done)
  return (
    <div className="space-y-10">
      <div>
        <LevelCard />
        <details className="mt-3 text-ink/75">
          <summary className="cursor-pointer font-medium text-ink">How points work</summary>
          <p className="mt-2 max-w-2xl leading-7">
            A lesson is worth {POINTS.lesson}, a right card {POINTS.rightCard}, a daily puzzle {POINTS.blindPlayed} plus {POINTS.blindSolved} if you
            solve it, each day you learn something {POINTS.activeDay}, and a finished daily flight {POINTS.flight} more. Your best game scores count too, up to {POINTS.gameCap} each. Drinking
            never earns points.
          </p>
        </details>
      </div>

      <section aria-labelledby="badges-title">
        <h2 id="badges-title" className="mb-5 text-2xl text-ink">
          Badges
        </h2>
        <Badges />
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="course-title">
          <h2 id="course-title" className="text-2xl text-ink">
            The course
          </h2>
          <ul className="mt-3 divide-y divide-ink/10 border-y border-ink/10">
            {TRACKS.map((t) => (
              <li key={t.id} className="grid grid-cols-[1fr_9rem] items-center gap-4 py-3">
                <Link href={trackHref(t.id)} className="font-semibold text-ink hover:underline">
                  {t.title}
                </Link>
                <TrackProgressBar stampIds={trackStampIds(t.id)} />
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="scores-title">
          <h2 id="scores-title" className="text-2xl text-ink">
            Your numbers
          </h2>
          <ul className="mt-3 divide-y divide-ink/10 border-y border-ink/10">
            {GAMES.map(([id, href, label]) => (
              <li key={id} className="flex justify-between gap-4 py-3">
                <Link href={href} className="font-semibold text-ink hover:underline">
                  {label}
                </Link>
                <span className="tabular-nums text-ink/75">{progress.highScores[id] ?? "Not played"}</span>
              </li>
            ))}
            <li className="flex justify-between gap-4 py-3">
              <Link href="/" className="font-semibold text-ink hover:underline">
                Daily flights finished
              </Link>
              <span className="tabular-nums text-ink/75">{progress.flights.length}</span>
            </li>
            <li className="flex justify-between gap-4 py-3">
              <span className="font-semibold text-ink">Longest run of days</span>
              <span className="tabular-nums text-ink/75">{progress.streak.best}</span>
            </li>
            <li className="flex justify-between gap-4 py-3">
              <Link href="/play/blind" className="font-semibold text-ink hover:underline">
                Daily puzzles solved
              </Link>
              <span className="tabular-nums text-ink/75">{blind.length ? `${blind.filter((b) => b.solved).length} of ${blind.length}` : "Not played"}</span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  )
}
