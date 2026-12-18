"use client"

import Link from "next/link"
import { useState } from "react"
import { Check, ChevronDown } from "lucide-react"
import { Glass, grapeColor } from "@/components/glass"
import { nextLesson } from "@/lib/study/next-lesson"
import { PATH } from "@/lib/study/path"
import type { CourseStep } from "@/lib/study/course"
import { useProgress } from "@/lib/use-progress"

// The path sways like a row of glasses set down by hand.
const SWAY = [0, 3, 4.5, 3, 0, -3, -4.5, -3]
const STAGE_COLORS = ["#7A1836", "#A02A47", "#7A1836", "#B8702B", "#4E0D24", "#D6B24C"]

function colorOf(step: CourseStep, stage: number): string {
  const grape = step.href.match(/^\/learn\/grapes\/([^/]+)$/)?.[1]
  return grape ? grapeColor(grape) : STAGE_COLORS[stage % STAGE_COLORS.length]
}

/** The whole course as glasses to fill, one lesson each. The stage you're on is laid out; the rest fold away. */
export function Journey() {
  const progress = useProgress()
  const done = new Set(progress?.stamps ?? [])
  const next = progress ? nextLesson(progress.stamps) : PATH[0].steps[0]
  const current = Math.max(PATH.findIndex((s) => s.steps.some((l) => l.stampId === next?.stampId)), 0)
  const [toggled, setToggled] = useState<Record<number, boolean>>({})

  return (
    <ol className="grid gap-4">
      {PATH.map((stage, s) => {
        const finished = stage.steps.filter((l) => done.has(l.stampId)).length
        const open = toggled[s] ?? s === current
        return (
          <li key={stage.title} className="rounded-[2rem] border border-ink/10 bg-white">
            <h3>
              <button type="button" aria-expanded={open} onClick={() => setToggled({ ...toggled, [s]: !open })} className="flex w-full items-center gap-4 px-5 py-4 text-left sm:px-6">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-sans text-ink/65">
                    Stage {s + 1}, {finished} of {stage.steps.length}
                  </span>
                  <span className="block font-display text-xl text-ink sm:text-2xl">{stage.title}</span>
                </span>
                {!open && (
                  <span className="hidden gap-1 sm:flex" aria-hidden>
                    {stage.steps.map((l) => (
                      <Glass key={l.stampId} color={colorOf(l, s)} empty={!done.has(l.stampId)} className="h-5 w-5" />
                    ))}
                  </span>
                )}
                <ChevronDown className={`h-5 w-5 shrink-0 text-ink/50 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
              </button>
            </h3>
            {open && (
              <div className="border-t border-ink/10 px-4 pb-8 pt-5">
                <p className="text-center text-ink/70">{stage.goal}</p>
                <ol className="mt-6 flex flex-col items-center gap-5">
                  {stage.steps.map((l, i) => {
                    const isDone = done.has(l.stampId)
                    const isNext = l.stampId === next?.stampId
                    return (
                      <li key={l.stampId} style={{ transform: `translateX(${SWAY[i % SWAY.length]}rem)` }}>
                        <Link href={l.href} className="group flex w-36 flex-col items-center text-center" aria-current={isNext ? "step" : undefined}>
                          {isNext && (
                            <span className="mb-2 rounded-full bg-rose-700 px-4 py-1.5 text-sm font-semibold text-white group-hover:bg-rose-800">
                              {done.size ? "Continue" : "Start"}
                            </span>
                          )}
                          <span className={`relative rounded-full transition-transform group-hover:scale-105 ${isNext ? "ring-4 ring-amber-300 ring-offset-4 ring-offset-white" : ""}`}>
                            <Glass color={colorOf(l, s)} empty={!isDone} className={isNext ? "h-20 w-20" : "h-16 w-16"} />
                            {isDone && (
                              <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-bottle-800 text-white">
                                <Check className="h-3.5 w-3.5" aria-label="Done" />
                              </span>
                            )}
                          </span>
                          <span className={`mt-2 text-sm leading-snug ${isNext ? "font-semibold text-ink" : isDone ? "text-ink/70" : "text-ink/80"} group-hover:underline`}>
                            {l.title.replace(/ \(.*\)$/, "")}
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ol>
              </div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
