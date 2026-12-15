"use client"

import { useId } from "react"
import { Glass } from "@/components/glass"

export const RATING_WORDS = ["Not for me", "It's fine", "Good", "Really good", "I'd buy it again"]

/** Five glasses to fill. Built on radio buttons, so arrow keys work. */
export function RatingInput({ value, onChange, label = "Your rating", color = "#7A1836" }: { value: number | null; onChange: (n: number) => void; label?: string; color?: string }) {
  const name = useId()
  return (
    <fieldset>
      <legend className="font-semibold text-ink">{label}</legend>
      <div className="mt-2 flex gap-1.5">
        {RATING_WORDS.map((word, i) => (
          <label key={word} className="cursor-pointer rounded-full has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bottle-600">
            <input type="radio" name={name} value={i + 1} checked={value === i + 1} onChange={() => onChange(i + 1)} className="sr-only" />
            <span className="sr-only">
              {i + 1} of 5, {word}
            </span>
            <Glass color={color} empty={value == null || value < i + 1} className="h-11 w-11" />
          </label>
        ))}
      </div>
      <p className="mt-2 min-h-6 text-ink/70" aria-hidden>
        {value ? RATING_WORDS[value - 1] : "Tap a glass"}
      </p>
    </fieldset>
  )
}

export function RatingDots({ rating, color }: { rating: number; color: string }) {
  return (
    <span role="img" aria-label={`Rated ${rating} of 5`} className="inline-flex gap-0.5">
      {RATING_WORDS.map((w, i) => (
        <Glass key={w} color={color} empty={rating < i + 1} className="h-4 w-4" />
      ))}
    </span>
  )
}
