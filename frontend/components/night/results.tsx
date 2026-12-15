"use client"

import Link from "next/link"
import { useState } from "react"
import { Glass, grapeColor } from "@/components/glass"
import { primary, secondary, textLink } from "@/lib/button-styles"
import { bagResults, shareNight, standings, type Night } from "@/lib/night"
import { setNight } from "@/lib/progress"

export function Results({ night }: { night: Night }) {
  const [copied, setCopied] = useState(false)
  const table = standings(night)
  const bags = bagResults(night)
  const winners = table.filter((s) => s.place === 1)
  const nobody = winners[0].right === 0

  async function share() {
    const text = shareNight(night, `${window.location.origin}/night`)
    try {
      if (navigator.share && /Mobi/i.test(navigator.userAgent)) return await navigator.share({ text })
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // cancelled, or the clipboard is blocked
    }
  }

  return (
    <>
      <section className="rounded-3xl bg-rose-900 px-6 py-12 text-center text-white">
        <p className="text-lg text-rose-100">{nobody ? "The wine wins" : winners.length > 1 ? "It's a tie" : "Best palate tonight"}</p>
        <h1 className="mt-2 break-words text-5xl">{nobody ? "Nobody got one" : winners.map((w) => w.name).join(" and ")}</h1>
        {!nobody && (
          <p className="mt-4 text-lg text-rose-100">
            {winners[0].right} of {night.bottles} right
          </p>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-2xl text-ink">Scores</h2>
        <ol className="mt-3 divide-y divide-ink/10 border-y border-ink/10">
          {table.map((s) => (
            <li key={s.name} className="flex items-center justify-between gap-4 py-3">
              <span className="font-semibold text-ink">
                <span className="mr-3 inline-block w-4 tabular-nums text-ink/65">{s.place}</span>
                {s.name}
              </span>
              <span className="tabular-nums text-ink/75">
                {s.right} of {night.bottles}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl text-ink">The bottles, best liked first</h2>
        <ul className="mt-3 divide-y divide-ink/10 rounded-3xl border border-ink/10 bg-white">
          {bags.map((b) => (
            <li key={b.bag} className="flex gap-4 p-4 sm:p-5">
              <Glass color={grapeColor(b.item.slug)} />
              <div className="min-w-0 flex-1">
                <p className="flex justify-between gap-4 font-semibold text-ink">
                  <span>
                    Bag {b.bag}: {b.item.label}
                  </span>
                  <span className="shrink-0 tabular-nums">{b.average.toFixed(1)} of 5</span>
                </p>
                <p className="text-ink/70">{b.guessedBy.length === 0 ? "Fooled everyone" : `Guessed by ${b.guessedBy.join(", ")}`}</p>
                <p className="mt-1 flex flex-wrap gap-x-5 text-sm">
                  <Link href={`/taste?grape=${b.item.slug}`} className={textLink} aria-label={`Write a tasting note about bag ${b.bag}`}>
                    Write a tasting note
                  </Link>
                  <Link href={`/learn/grapes/${b.item.slug}`} className={textLink} aria-label={`Read about the grape in bag ${b.bag}`}>
                    Read about the grape
                  </Link>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={share} className={primary}>
          {copied ? "Copied" : "Share the result"}
        </button>
        <button type="button" onClick={() => setNight(null)} className={secondary}>
          Plan another night
        </button>
      </div>
    </>
  )
}
