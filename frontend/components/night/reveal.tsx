"use client"

import { primary } from "@/lib/button-styles"
import { BAGS, nightItems, withAnswer, type Night } from "@/lib/night"
import { setNight } from "@/lib/progress"

export function Reveal({ night }: { night: Night }) {
  const items = nightItems(night)
  const left = night.answers.filter((a) => a == null).length
  return (
    <section>
      <h1 className="text-4xl text-ink">Take off the bags</h1>
      <p className="mt-2 text-lg leading-8 text-ink/75">All the guesses are in. Pull out each bottle and tap what it was.</p>
      <div className="mt-8 space-y-7">
        {night.answers.map((answer, bag) => (
          <fieldset key={bag}>
            <legend className="font-display text-2xl text-ink">Bag {BAGS[bag]}</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {items.map((item) => {
                const on = answer === item.id
                const elsewhere = !on && night.answers.includes(item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setNight(withAnswer(night, bag, item.id))}
                    className={`rounded-full border px-5 py-2.5 font-semibold transition-colors ${
                      on ? "border-bottle-800 bg-bottle-800 text-white" : `border-ink/25 bg-white hover:border-ink/50 ${elsewhere ? "text-ink/60" : "text-ink"}`
                    }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
          </fieldset>
        ))}
      </div>
      <button type="button" disabled={left > 0} onClick={() => setNight({ ...night, phase: "results" })} className={`${primary} mt-10`}>
        {left > 0 ? `${left} ${left === 1 ? "bag" : "bags"} to go` : "Who won?"}
      </button>
    </section>
  )
}
