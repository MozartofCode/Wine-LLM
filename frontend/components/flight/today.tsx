"use client"

import Link from "next/link"
import { Check } from "lucide-react"
import { Glass } from "@/components/glass"
import { primary, textLink } from "@/lib/button-styles"
import { flightView } from "@/lib/flight"
import { withDefaults } from "@/lib/progress"
import { nextLesson } from "@/lib/study/next-lesson"
import { useProgress } from "@/lib/use-progress"

const BLANK = withDefaults(null)
const BUTTON = { lesson: "Start the lesson", cards: "Review the cards", play: "Play today's game" }

/** One thing to do, and one button to do it. */
export function Today() {
  const progress = useProgress()
  const p = progress ?? BLANK
  const flight = flightView(p)
  const next = flight.next
  const another = nextLesson(p.stamps)

  return (
    <section aria-label="Today" className="rounded-[2rem] border border-ink/10 bg-white p-6 text-center sm:p-9">
      {next ? (
        <>
          <p className="text-ink/65">{next.id === "lesson" ? next.about : `Step ${flight.done + 1} of 3 today`}</p>
          <h2 className="mt-1 text-2xl leading-snug text-ink sm:text-3xl">{next.title}</h2>
          <Link href={next.href} className={`${primary} mt-6 w-full !py-4 text-lg`}>
            {BUTTON[next.id]}
          </Link>
        </>
      ) : (
        <>
          <h2 className="text-2xl leading-snug text-ink sm:text-3xl">Done for today</h2>
          <p className="mt-2 text-ink/70">Come back tomorrow to keep your streak.</p>
          {another && (
            <Link href={another.href} className={`${textLink} mt-5 inline-block`}>
              Do another lesson
            </Link>
          )}
        </>
      )}

      <ol className="mt-8 flex justify-center gap-7 border-t border-ink/10 pt-6" aria-label={`Today: ${flight.done} of 3 done`}>
        {flight.parts.map((part) => (
          <li key={part.id}>
            <Link href={part.href} className="group flex flex-col items-center gap-1.5 text-sm text-ink/70 hover:text-ink">
              <span className="relative">
                <Glass color={part.color} empty={!part.done} className="h-11 w-11" />
                {part.done && (
                  <span className="absolute -bottom-0.5 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-bottle-800 text-white">
                    <Check className="h-3 w-3" aria-label="Done" />
                  </span>
                )}
              </span>
              <span className="group-hover:underline">{part.label}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
