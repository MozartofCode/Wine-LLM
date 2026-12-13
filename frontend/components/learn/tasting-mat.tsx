"use client"

import Link from "next/link"
import { Check } from "lucide-react"
import { Glass, grapeColor } from "@/components/glass"
import { lessonStamp } from "@/content/learn"
import { GRAPES } from "@/content/learn/grapes"
import { useProgress } from "@/lib/use-progress"

const byBody = [...GRAPES].sort((a, b) => a.profile.body - b.profile.body)
const ROWS = [
  { label: "White grapes", grapes: byBody.filter((g) => g.color === "white") },
  { label: "Red grapes", grapes: byBody.filter((g) => g.color === "red") },
]

/** The paper mat from a wine class: one glass per grape, lightest to fullest. */
export function TastingMat() {
  const progress = useProgress()
  const learned = new Set(progress?.stamps ?? [])

  return (
    <div className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-7">
      {ROWS.map((row) => (
        <section key={row.label} aria-label={row.label} className="mb-6 last:mb-0">
          <p className="mb-3 flex justify-between text-sm text-ink/65">
            <span className="font-semibold text-ink">{row.label}</span>
            <span>lightest to fullest</span>
          </p>
          <ul className="grid grid-cols-5 gap-x-2 gap-y-4">
            {row.grapes.map((g) => {
              const done = learned.has(lessonStamp("grapes", g.slug))
              return (
                <li key={g.slug}>
                  <Link href={`/learn/grapes/${g.slug}`} className="group flex flex-col items-center gap-1.5 text-center">
                    <span className="relative">
                      <Glass color={grapeColor(g.slug)} className="h-12 w-12 transition-transform duration-200 group-hover:scale-110 sm:h-16 sm:w-16" />
                      {done && (
                        <span className="absolute -right-0.5 -top-0.5 rounded-full bg-bottle-600 p-0.5 text-white ring-2 ring-white">
                          <Check className="h-3 w-3" aria-label="Learned" />
                        </span>
                      )}
                    </span>
                    <span className="text-xs leading-tight text-ink/80 group-hover:text-ink group-hover:underline sm:text-[13px]">
                      {g.name.split(" /")[0]}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
