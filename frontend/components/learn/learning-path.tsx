"use client"

import Link from "next/link"
import { useState } from "react"
import { Check, ChevronDown } from "lucide-react"
import { primary } from "@/lib/button-styles"
import { nextLesson } from "@/lib/study/next-lesson"
import { PATH } from "@/lib/study/path"
import { useProgress } from "@/lib/use-progress"

/** The course as a line to follow. Only the stage you're on is open, so the page stays short. */
export function LearningPath() {
  const progress = useProgress()
  const done = new Set(progress?.stamps ?? [])
  const next = progress ? nextLesson(progress.stamps) : null
  const [toggled, setToggled] = useState<Record<number, boolean>>({})
  const current = Math.max(PATH.findIndex((stage) => stage.steps.some((l) => l.stampId === next?.stampId)), 0)

  return (
    <ol>
      {PATH.map((stage, s) => {
        const finished = stage.steps.filter((l) => done.has(l.stampId)).length
        const complete = finished === stage.steps.length
        const open = toggled[s] ?? s === current
        return (
          <li key={stage.title} className="relative pb-5 pl-12 sm:pl-16">
            {s < PATH.length - 1 && <span aria-hidden className={`absolute bottom-0 left-[1.1875rem] top-2 w-0.5 sm:left-[1.4375rem] ${complete ? "bg-rose-700" : "bg-ink/15"}`} />}
            <span aria-hidden className="absolute left-0 top-0 h-10 w-10 sm:h-12 sm:w-12">
              <StageGlass share={finished / stage.steps.length} />
            </span>
            <h2>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setToggled({ ...toggled, [s]: !open })}
                className="flex w-full items-center gap-3 py-1.5 text-left sm:py-2.5"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-xl text-ink sm:text-2xl">{stage.title}</span>
                  <span className="block font-sans text-sm text-ink/65">{open ? stage.goal : `${finished} of ${stage.steps.length} done`}</span>
                </span>
                <ChevronDown className={`h-5 w-5 shrink-0 text-ink/50 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
              </button>
            </h2>
            {open && (
              <ul className="mb-4 mt-3 divide-y divide-ink/10 rounded-3xl border border-ink/10 bg-white">
                {stage.steps.map((l) => {
                  const isDone = done.has(l.stampId)
                  const isNext = l.stampId === next?.stampId
                  return (
                    <li key={l.stampId} className={`flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5 ${isNext ? "bg-amber-50 first:rounded-t-3xl last:rounded-b-3xl" : ""}`}>
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${isDone ? "border-rose-700 bg-rose-700 text-white" : "border-ink/20"}`}>
                        {isDone && <Check className="h-3.5 w-3.5" aria-label="Done" />}
                      </span>
                      <span className="min-w-0 flex-1 basis-44">
                        <Link href={l.href} className="font-semibold text-ink hover:text-rose-700 hover:underline">
                          {l.title}
                        </Link>
                        {l.minutes && <span className="ml-2 whitespace-nowrap text-sm text-ink/65">{l.minutes} min</span>}
                      </span>
                      {isNext && (
                        <Link href={l.href} className={`${primary} !px-5 !py-2`} aria-label={`${done.size ? "Continue" : "Start"}: ${l.title}`}>
                          {done.size ? "Continue" : "Start here"}
                        </Link>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/** Fills up as the stage is finished. */
function StageGlass({ share }: { share: number }) {
  return (
    <svg viewBox="0 0 48 48" className="block h-full w-full">
      <circle cx="24" cy="24" r="22.5" fill="white" stroke={share > 0 ? "#761D3B" : "#A9B5AD"} strokeWidth="2" />
      {share > 0 && <circle cx="24" cy="24" r={6 + share * 12} fill="#761D3B" className="transition-all duration-700" />}
    </svg>
  )
}
