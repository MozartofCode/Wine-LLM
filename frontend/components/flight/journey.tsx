"use client"

import Link from "next/link"
import { useState } from "react"
import { Check, ChevronDown, Lock } from "lucide-react"
import { Glass, grapeColor } from "@/components/glass"
import { COUNTRY_TO_REGION_SLUG } from "@/content/learn"
import { getCountryFlag } from "@/lib/country-flags"
import type { CourseStep } from "@/lib/study/course"
import { nextLesson } from "@/lib/study/next-lesson"
import { PATH } from "@/lib/study/path"
import { useProgress } from "@/lib/use-progress"

// The path sways from side to side, like stops on a road.
const SWAY = [0, 3, 4.5, 3, 0, -3, -4.5, -3]
const STAGE_COLORS = ["#7A1836", "#A02A47", "#7A1836", "#B8702B", "#4E0D24", "#D6B24C"]

/** A region lesson shows the flags of its countries. */
function flagsOf(step: CourseStep): string | null {
  const slug = step.href.match(/^\/learn\/regions\/([^/]+)$/)?.[1]
  if (!slug) return null
  return Object.entries(COUNTRY_TO_REGION_SLUG)
    .filter(([, s]) => s === slug)
    .map(([country]) => getCountryFlag(country))
    .join("")
}

function Stop({ step, stage, size }: { step: CourseStep; stage: number; size: string }) {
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

/** The course as one road. Each lesson opens the next. */
export function Journey() {
  const progress = useProgress()
  const done = new Set(progress?.stamps ?? [])
  const next = progress ? nextLesson(progress.stamps) : PATH[0].steps[0]
  const current = PATH.findIndex((s) => s.steps.some((l) => l.stampId === next?.stampId))
  const [toggled, setToggled] = useState<Record<number, boolean>>({})

  return (
    <ol className="grid gap-3">
      {PATH.map((stage, s) => {
        const finished = stage.steps.filter((l) => done.has(l.stampId)).length
        const complete = finished === stage.steps.length
        const open = toggled[s] ?? s === current
        return (
          <li key={stage.title}>
            <h3>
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
            </h3>
            {open && (
              <ol className="flex flex-col items-center gap-6 pb-6 pt-7">
                {stage.steps.map((l, i) => {
                  const isDone = done.has(l.stampId)
                  const isNext = l.stampId === next?.stampId
                  const title = l.title.replace(/ \(.*\)$/, "")
                  const body = (
                    <>
                      {isNext && <span className="mb-2 rounded-full bg-rose-700 px-5 py-2 font-semibold text-white group-hover:bg-rose-800">{done.size ? "Continue" : "Start"}</span>}
                      <span className={`relative rounded-full ${isNext ? "ring-4 ring-amber-300 ring-offset-4 ring-offset-paper" : ""} ${isDone || isNext ? "" : "opacity-45 grayscale"}`}>
                        <Stop step={l} stage={s} size={isNext ? "h-20 w-20" : "h-16 w-16"} />
                        {isDone && (
                          <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-paper bg-bottle-800 text-white">
                            <Check className="h-3.5 w-3.5" aria-label="Done" />
                          </span>
                        )}
                      </span>
                      <span className={`mt-2 text-sm leading-snug ${isNext ? "font-semibold text-ink" : isDone ? "text-ink/75 group-hover:underline" : "text-ink/55"}`}>{title}</span>
                    </>
                  )
                  return (
                    <li key={l.stampId} style={{ transform: `translateX(${SWAY[i % SWAY.length]}rem)` }}>
                      {isDone || isNext ? (
                        <Link href={l.href} className="group flex w-36 flex-col items-center text-center" aria-current={isNext ? "step" : undefined}>
                          {body}
                        </Link>
                      ) : (
                        <span className="flex w-36 flex-col items-center text-center" aria-label={`${title}, locked`}>
                          {body}
                        </span>
                      )}
                    </li>
                  )
                })}
              </ol>
            )}
          </li>
        )
      })}
    </ol>
  )
}
