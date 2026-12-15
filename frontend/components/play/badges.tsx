"use client"

import { BADGES } from "@/lib/rewards"
import { useProgress } from "@/lib/use-progress"

/** Wine medals: gold once earned, with how far along you are until then. */
export function Badges() {
  const progress = useProgress()
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
      {BADGES.map((b) => {
        const have = progress ? Math.min(b.have(progress), b.goal) : 0
        const earned = have >= b.goal
        return (
          <li key={b.id} className="flex flex-col items-center text-center">
            <Medal share={have / b.goal} />
            <p className={`mt-2 font-semibold ${earned ? "text-ink" : "text-ink/70"}`}>{b.name}</p>
            <p className="text-sm leading-5 text-ink/65">{b.how}</p>
            <p className="mt-0.5 text-sm tabular-nums text-ink/65">{earned ? <span className="font-semibold text-amber-700">Earned</span> : b.goal > 1 ? `${have} of ${b.goal}` : "Not yet"}</p>
          </li>
        )
      })}
    </ul>
  )
}

const AROUND = 2 * Math.PI * 28

function Medal({ share }: { share: number }) {
  const earned = share >= 1
  return (
    <svg viewBox="0 0 64 64" className="h-20 w-20" aria-hidden>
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
