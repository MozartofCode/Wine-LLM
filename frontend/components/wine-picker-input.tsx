"use client"

import { useEffect, useState } from "react"
import { Input } from "@/components/ui/input"
import { API_URL } from "@/lib/api"
import { shortWineTitle, roughPrice } from "@/lib/wine-format"
import type { Wine } from "@/lib/types"

interface WinePickerInputProps {
  excludeIds: number[]
  onSelect: (wine: Wine) => void
  label?: string
  placeholder?: string
}

const MIN_CHARS = 3
const TYPING_PAUSE_MS = 300

/** Searches the whole catalog by name while you type. */
export function WinePickerInput({ excludeIds, onSelect, label = "Find a wine to compare", placeholder = "Add a wine: winery, name or grape" }: WinePickerInputProps) {
  const [query, setQuery] = useState("")
  const [found, setFound] = useState<{ query: string; wines: Wine[] | null } | null>(null)
  const trimmed = query.trim()

  useEffect(() => {
    if (trimmed.length < MIN_CHARS) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      fetch(`${API_URL}/api/wines?page_size=10&q=${encodeURIComponent(trimmed)}`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((data) => setFound({ query: trimmed, wines: data.wines }))
        .catch(() => {
          if (!controller.signal.aborted) setFound({ query: trimmed, wines: null })
        })
    }, TYPING_PAUSE_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [trimmed])

  const current = trimmed.length >= MIN_CHARS && found?.query === trimmed ? found : null
  const matches = current?.wines?.filter((w) => !excludeIds.includes(w.id)).slice(0, 7) ?? []

  return (
    <div className="relative">
      <Input
        type="search"
        value={query}
        maxLength={100}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-12 bg-white text-base"
      />
      {current && (
        <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-ink/20 bg-white shadow-lg" aria-live="polite">
          {matches.map((wine) => (
            <button
              key={wine.id}
              type="button"
              onClick={() => {
                onSelect(wine)
                setQuery("")
              }}
              className="w-full border-b border-ink/10 px-4 py-2.5 text-left last:border-0 hover:bg-paper"
            >
              <span className="block text-sm font-medium text-ink">{shortWineTitle(wine.title)}</span>
              <span className="text-sm text-ink/65">{[wine.variety, wine.price != null && roughPrice(wine.price)].filter(Boolean).join(", ")}</span>
            </button>
          ))}
          {matches.length === 0 && (
            <p className="px-4 py-3 text-sm text-ink/70">
              {current.wines ? "No wine by that name. Try fewer words." : "The search didn't load. Keep typing to try again."}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
