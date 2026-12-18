"use client"

import { useState } from "react"
import { BADGES } from "@/lib/rewards"
import { useProgress } from "@/lib/use-progress"

const FIRST = 6

/** Wine medals: the ones you have and the ones you're closest to come first. */
export function Badges() {
  const progress = useProgress()
  const [all, setAll] = useState(false)
  const badges = BADGES.map((b) => {
    const have = progress ? Math.min(b.have(progress), b.goal) : 0
    return { ...b, have, share: have / b.goal }
  }).sort((a, b) => b.share - a.share)
  const shown = all ? badges : badges.slice(0, FIRST)

  return (
    <>
      <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
        {shown.map((b) => {
          const earned = b.share >= 1
          return (
            <li key={b.id} className="flex flex-col items-center text-center">
              <Medal share={b.share} />
              <p className={`mt-2 text-sm font-semibold leading-tight ${earned ? "text-ink" : "text-ink/75"}`}>{b.name}</p>
              <p className="mt-0.5 text-xs leading-4 text-ink/65">
                {earned ? <span className="font-semibold text-amber-700">Earned</span> : b.goal > 1 && b.have > 0 ? `${b.have} of ${b.goal}` : b.how}
              </p>
            </li>
          )
        })}
      </ul>
      {badges.length > FIRST && (
        <button type="button" onClick={() => setAll(!all)} className="mt-6 font-medium text-rose-700 underline underline-offset-4 hover:text-rose-900">
          {all ? "Show fewer" : `Show all ${badges.length} badges`}
        </button>
      )}
    </>
  )
}

const AROUND = 2 * Math.PI * 28

function Medal({ share }: { share: number }) {
  const earned = share >= 1
  return (
    <svg viewBox="0 0 64 64" className="h-16 w-16 sm:h-20 sm:w-20" aria-hidden>
      <circle cx="32" cy="32" r="28" fill={earned ? "#E8DC9F" : "white"} stroke={earned ? "#AE9330" : "#D5DCD7"} strokeWidth="4" />
      {!earned && share > 0 && (
        <circle cx="32" cy="32" r="28" fill="none" stroke="#AE9330" strokeWidth="4" strokeDasharray={`${share * AROUND} ${AROUND}`} transform="rotate(-90 32 32)" strokeLinecap="round" />
      )}
      <path
        d="M24 17 H40 C41 28 39 36 32 37 C25 36 23 28 24 17Z M32 37 V46 M26 47 H38"
        fill={earned ? "#7A1836" : "none"}
        stroke={earned ? "#54451A" : "#A9B5AD"}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
