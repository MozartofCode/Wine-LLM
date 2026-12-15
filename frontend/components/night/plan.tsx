"use client"

import { useState } from "react"
import { Glass, grapeColor } from "@/components/glass"
import { primary } from "@/lib/button-styles"
import { BUDGETS, MAX_GUESTS, MIN_BOTTLES, MIN_GUESTS, THEMES, getTheme, guestNames, startNight } from "@/lib/night"
import { setNight } from "@/lib/progress"

const choice = (on: boolean) =>
  `rounded-full border px-5 py-2.5 font-semibold transition-colors ${on ? "border-bottle-800 bg-bottle-800 text-white" : "border-ink/25 bg-white text-ink hover:border-ink/50"}`

export function Plan() {
  const [themeId, setThemeId] = useState(THEMES[0].id)
  const [bottles, setBottles] = useState(MIN_BOTTLES)
  const [budget, setBudget] = useState<number>(BUDGETS[0])
  const [names, setNames] = useState(["", "", ""])
  const theme = getTheme(themeId)!
  const guests = guestNames(names)
  const bottleChoices = Array.from({ length: theme.items.length - MIN_BOTTLES + 1 }, (_, i) => MIN_BOTTLES + i)

  return (
    <>
      <h1 className="text-4xl text-ink sm:text-5xl">Tasting Night</h1>
      <p className="mt-3 max-w-xl text-lg leading-8 text-ink/75">
        Put the bottles in bags, pass this phone around, and guess what&apos;s what. The host doesn&apos;t know either, so everybody plays.
      </p>

      <form
        className="mt-10 space-y-10"
        onSubmit={(e) => {
          e.preventDefault()
          if (guests.length >= MIN_GUESTS) setNight(startNight(themeId, bottles, budget, guests))
        }}
      >
        <fieldset>
          <legend className="font-display text-2xl text-ink">Pick a theme</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {THEMES.map((t) => (
              <label
                key={t.id}
                className="flex cursor-pointer flex-col rounded-3xl border-2 border-ink/10 bg-white p-5 transition-colors hover:border-ink/40 has-[:checked]:border-bottle-800 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bottle-600"
              >
                <input type="radio" name="theme" value={t.id} checked={t.id === themeId} onChange={() => (setThemeId(t.id), setBottles((b) => Math.min(b, t.items.length)))} className="sr-only" />
                <span className="flex gap-1" aria-hidden>
                  {t.items.map((i) => (
                    <Glass key={i.id} color={grapeColor(i.slug)} className="h-8 w-8" />
                  ))}
                </span>
                <span className="mt-3 text-lg font-semibold text-ink">{t.name}</span>
                <span className="leading-6 text-ink/70">{t.about}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-8 sm:grid-cols-2">
          {bottleChoices.length > 1 && (
            <div role="group" aria-labelledby="bottles-label">
              <p id="bottles-label" className="font-semibold text-ink">
                How many bottles?
              </p>
              <div className="mt-3 flex gap-2">
                {bottleChoices.map((n) => (
                  <button key={n} type="button" aria-pressed={bottles === n} onClick={() => setBottles(n)} className={choice(bottles === n)}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}
          {theme.usesBudget && (
            <div role="group" aria-labelledby="budget-label">
              <p id="budget-label" className="font-semibold text-ink">
                Most to spend on a bottle
              </p>
              <div className="mt-3 flex gap-2">
                {BUDGETS.map((n) => (
                  <button key={n} type="button" aria-pressed={budget === n} onClick={() => setBudget(n)} className={choice(budget === n)}>
                    ${n}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <fieldset>
          <legend className="font-display text-2xl text-ink">Who&apos;s playing?</legend>
          <p className="mt-1 text-ink/70">
            {MIN_GUESTS} to {MAX_GUESTS} people, all of legal drinking age. Names stay on this phone.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {names.map((name, i) => (
              <input
                key={i}
                value={name}
                maxLength={20}
                autoComplete="off"
                aria-label={`Player ${i + 1}`}
                placeholder={i === 0 ? "Your name" : `Player ${i + 1}`}
                onChange={(e) => setNames(names.map((n, j) => (j === i ? e.target.value : n)))}
                className="rounded-lg border border-ink/25 bg-white px-4 py-3 text-base placeholder:text-ink/50"
              />
            ))}
          </div>
          {names.length < MAX_GUESTS && (
            <button type="button" onClick={() => setNames([...names, ""])} className="mt-3 font-medium text-rose-700 underline underline-offset-4 hover:text-rose-900">
              Add another player
            </button>
          )}
        </fieldset>

        <button type="submit" disabled={guests.length < MIN_GUESTS} className={primary}>
          {guests.length < MIN_GUESTS ? "Add at least two names" : "Get the shopping list"}
        </button>
      </form>
    </>
  )
}
