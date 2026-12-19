"use client"

import Link from "next/link"
import { useState, type ReactNode } from "react"
import { Check, ChevronDown, Dices, Layers, Lock } from "lucide-react"
import { Glass, grapeColor } from "@/components/glass"
import { COUNTRY_TO_REGION_SLUG } from "@/content/learn"
import { getCountryFlag } from "@/lib/country-flags"
import { flightView, type FlightPartView } from "@/lib/flight"
import { withDefaults } from "@/lib/progress"
import type { CourseStep } from "@/lib/study/course"
import { nextLesson } from "@/lib/study/next-lesson"
import { PATH } from "@/lib/study/path"
import { useProgress } from "@/lib/use-progress"

// The road sways from side to side, like stops on a map.
const SWAY = [0, 3, 4.5, 3, 0, -3, -4.5, -3]
const STAGE_COLORS = ["#7A1836", "#A02A47", "#7A1836", "#B8702B", "#4E0D24", "#D6B24C"]
const BLANK = withDefaults(null)

/** A region lesson shows the flags of its countries. */
function flagsOf(step: CourseStep): string | null {
  const slug = step.href.match(/^\/learn\/regions\/([^/]+)$/)?.[1]
  if (!slug) return null
  return Object.entries(COUNTRY_TO_REGION_SLUG)
    .filter(([, s]) => s === slug)
    .map(([country]) => getCountryFlag(country))
    .join("")
}

function LessonMark({ step, stage, size }: { step: CourseStep; stage: number; size: string }) {
  const flags = flagsOf(step)
  if (flags) {
    return (
      <span aria-hidden className={`flex items-center justify-center rounded-full border-2 border-ink/15 bg-white ${size} ${flags.length > 4 ? "text-xl" : "text-3xl"}`}>
        {flags}
      </span>
    )
  }
  const grape = step.href.match(/^\/learn\/grapes\/([^/]+)$/)?.[1]
  return <Glass color={grape ? grapeColor(grape) : STAGE_COLORS[stage % STAGE_COLORS.length]} className={size} />
}

const Tick = () => (
  <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-paper bg-bottle-800 text-white">
    <Check className="h-3.5 w-3.5" aria-label="Done" />
  </span>
)

const Pill = ({ children }: { children: ReactNode }) => (
  <span className="mb-2 rounded-full bg-rose-700 px-5 py-2 font-semibold text-white group-hover:bg-rose-800">{children}</span>
)

/** Today's cards or game, as a stop on the road. */
function PracticeStop({ part, active }: { part: FlightPartView; active: boolean }) {
  const Icon = part.id === "cards" ? Layers : Dices
  return (
    <Link href={part.href} className="group flex w-36 flex-col items-center text-center" aria-current={active ? "step" : undefined}>
      {active && <Pill>{part.id === "cards" ? "Review" : "Play"}</Pill>}
      <span
        className={`relative flex h-14 w-14 items-center justify-center rounded-2xl ${
          part.done ? "bg-amber-200 text-amber-900" : active ? "bg-white text-rose-700 ring-4 ring-amber-300 ring-offset-4 ring-offset-paper" : "border-2 border-dashed border-ink/20 text-ink/40"
        }`}
      >
        <Icon className="h-6 w-6" aria-hidden />
        {part.done && <Tick />}
      </span>
      <span className={`mt-2 text-sm leading-snug ${active ? "font-semibold text-ink" : "text-ink/60"} group-hover:underline`}>
        {part.id === "cards" ? part.title : `Game: ${part.title}`}
      </span>
    </Link>
  )
}

/** The whole course as one road: a lesson, then cards and a game, then the next lesson. */
export function Journey() {
  const progress = useProgress()
  const p = progress ?? BLANK
  const done = new Set(p.stamps)
  const next = nextLesson(p.stamps)
  const flight = flightView(p)
  const [lessonPart, cards, play] = flight.parts
  const current = PATH.findIndex((s) => s.steps.some((l) => l.stampId === next?.stampId))
  const [toggled, setToggled] = useState<Record<number, boolean>>({})
  const practice = [cards, play].map((part) => <PracticeStop key={part.id} part={part} active={flight.next?.id === part.id} />)

  return (
    <>
      {flight.finished && <p className="mb-4 rounded-2xl bg-amber-100 px-5 py-3 text-center font-medium text-amber-950">Done for today. See you tomorrow.</p>}
      <ol className="grid gap-3">
        {PATH.map((stage, s) => {
          const finished = stage.steps.filter((l) => done.has(l.stampId)).length
          const complete = finished === stage.steps.length
          const open = toggled[s] ?? s === current
          const stops: ReactNode[] = []
          for (const l of stage.steps) {
            const isDone = done.has(l.stampId)
            const isNext = l.stampId === next?.stampId
            const isActive = isNext && flight.next?.id === "lesson"
            const title = l.title.replace(/ \(.*\)$/, "")
            const body = (
              <>
                {isActive && <Pill>{done.size ? "Continue" : "Start"}</Pill>}
                <span className={`relative rounded-full ${isActive ? "ring-4 ring-amber-300 ring-offset-4 ring-offset-paper" : ""} ${isDone || isNext ? "" : "opacity-45 grayscale"}`}>
                  <LessonMark step={l} stage={s} size={isActive ? "h-20 w-20" : "h-16 w-16"} />
                  {isDone && <Tick />}
                </span>
                <span className={`mt-2 text-sm leading-snug ${isActive ? "font-semibold text-ink" : isDone || isNext ? "text-ink/75 group-hover:underline" : "text-ink/55"}`}>{title}</span>
              </>
            )
            // Once today's lesson is done, the cards and the game come before the next one.
            if (isNext && lessonPart.done) stops.push(...practice)
            stops.push(
              isDone || isNext ? (
                <Link key={l.stampId} href={l.href} className="group flex w-36 flex-col items-center text-center" aria-current={isActive ? "step" : undefined}>
                  {body}
                </Link>
              ) : (
                <span key={l.stampId} className="flex w-36 flex-col items-center text-center" aria-label={`${title}, locked`}>
                  {body}
                </span>
              ),
            )
            if (isNext && !lessonPart.done) stops.push(...practice)
          }
          return (
            <li key={stage.title}>
              <h2>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setToggled({ ...toggled, [s]: !open })}
                  className={`flex w-full items-center gap-3 rounded-2xl px-5 py-3.5 text-left ${s === current ? "bg-bottle-900 text-white" : "border border-ink/10 bg-white text-ink"}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-lg leading-snug">{stage.title}</span>
                    <span className={`block font-sans text-sm ${s === current ? "text-bottle-100" : "text-ink/65"}`}>
                      {finished} of {stage.steps.length} lessons
                    </span>
                  </span>
                  {complete ? (
                    <Check className="h-5 w-5 shrink-0 text-bottle-600" aria-label="Finished" />
                  ) : (
                    s !== current && finished === 0 && <Lock className="h-4 w-4 shrink-0 text-ink/40" aria-label="Locked" />
                  )}
                  <ChevronDown className={`h-5 w-5 shrink-0 opacity-60 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
                </button>
              </h2>
              {open && (
                <ol className="flex flex-col items-center gap-6 pb-6 pt-7">
                  {stops.map((stop, i) => (
                    <li key={i} style={{ transform: `translateX(${SWAY[i % SWAY.length]}rem)` }}>
                      {stop}
                    </li>
                  ))}
                </ol>
              )}
            </li>
          )
        })}
      </ol>

      {/* With every lesson passed, the daily round keeps going: a check to retake, cards and a game. */}
      {!next && (
        <ol className="mt-8 flex flex-col items-center gap-6">
          <li>
            <Link href={lessonPart.href} className="group flex w-36 flex-col items-center text-center">
              {flight.next?.id === "lesson" && <Pill>Retake</Pill>}
              <span className="relative">
                <Glass color={lessonPart.color} empty={!lessonPart.done} className="h-16 w-16" />
                {lessonPart.done && <Tick />}
              </span>
              <span className="mt-2 text-sm leading-snug text-ink/75 group-hover:underline">{lessonPart.title}</span>
            </Link>
          </li>
          {practice.map((stop, i) => (
            <li key={i}>{stop}</li>
          ))}
        </ol>
      )}
    </>
  )
}
