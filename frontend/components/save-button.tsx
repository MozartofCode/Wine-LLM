"use client"

import { Bookmark } from "lucide-react"
import type { WineRef } from "@/lib/cellar"
import { toggleSaved } from "@/lib/progress"
import { shortWineTitle } from "@/lib/wine-format"
import { useProgress } from "@/lib/use-progress"

/** Keeps a wine under "To try" in My Cellar. */
export function SaveButton({ wine, large = false }: { wine: WineRef; large?: boolean }) {
  const progress = useProgress()
  const saved = progress?.saved.some((w) => w.id === wine.id) ?? false
  const look = saved ? "border-bottle-800 bg-bottle-800 text-white" : "border-ink/25 bg-white text-ink hover:border-ink/50"

  return (
    <button
      type="button"
      disabled={!progress}
      aria-pressed={saved}
      aria-label={large ? undefined : `Save ${shortWineTitle(wine.title)}`}
      title={saved ? "Saved to try" : "Save to try"}
      onClick={() => toggleSaved(wine)}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full border text-sm font-semibold transition-colors ${look} ${large ? "px-5 py-2.5" : "h-10 w-10"}`}
    >
      <Bookmark className="h-4 w-4" fill={saved ? "currentColor" : "none"} aria-hidden />
      {large && (saved ? "Saved to try" : "Save to try")}
    </button>
  )
}
