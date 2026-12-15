"use client"

import { useEffect, useRef } from "react"
import { Guessing } from "@/components/night/guessing"
import { Plan } from "@/components/night/plan"
import { Results } from "@/components/night/results"
import { Reveal } from "@/components/night/reveal"
import { Shopping } from "@/components/night/shopping"
import { setNight } from "@/lib/progress"
import { useProgress } from "@/lib/use-progress"

/** One night at a time, kept in this browser so a locked phone or a refresh loses nothing. */
export function NightContent() {
  const progress = useProgress()
  const phase = progress ? (progress.night?.phase ?? "plan") : null
  const last = useRef(phase)

  useEffect(() => {
    if (last.current && last.current !== phase) window.scrollTo({ top: 0 })
    last.current = phase
  }, [phase])

  if (!progress) return <div className="h-96 animate-pulse rounded-3xl bg-white" />
  const { night } = progress
  if (!night) return <Plan />

  return (
    <>
      {night.phase === "shop" && <Shopping night={night} />}
      {night.phase === "taste" && <Guessing night={night} />}
      {night.phase === "reveal" && <Reveal night={night} />}
      {night.phase === "results" && <Results night={night} />}
      {night.phase !== "results" && (
        <p className="mt-12 border-t border-ink/10 pt-5 text-ink/70">
          Plans changed?{" "}
          <button
            type="button"
            onClick={() => window.confirm("End this Tasting Night? Its guesses will be lost.") && setNight(null)}
            className="font-medium underline underline-offset-4 hover:text-ink"
          >
            End this night
          </button>
        </p>
      )}
    </>
  )
}
