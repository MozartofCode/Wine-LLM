import { GRAPES } from "@/content/learn/grapes"
import type { WineCategory } from "@/lib/wine-visual"

/** A glass seen from above on a tasting mat: a rim, and the wine inside it. */
export function Glass({ color, empty = false, className = "h-10 w-10" }: { color: string; empty?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`shrink-0 ${className}`} aria-hidden>
      <circle cx="20" cy="20" r="18.5" fill="white" stroke={empty ? "#B9C4BD" : color} strokeOpacity={empty ? 1 : 0.45} strokeWidth="1.5" />
      {!empty && (
        <>
          <circle cx="20" cy="20" r="14.5" fill={color} />
          <path d="M10.5 17.5a10 10 0 0 1 7-7" fill="none" stroke="white" strokeOpacity="0.55" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

export const STYLE_COLORS: Record<WineCategory, string> = {
  red: "#7A1836",
  white: "#E3CE72",
  rose: "#EBA08F",
  sparkling: "#EFE0A0",
  dessert: "#B8702B",
  unknown: "#A9B5AD",
}

// Illustrative tints: the fuller the body in our lesson profile, the deeper the color.
const REDS = ["#B4405A", "#A02A47", "#7A1836", "#4E0D24"]
const WHITES = ["#F0E5A3", "#E6D27C", "#D6B24C"]

export function grapeColor(slug: string): string {
  const grape = GRAPES.find((g) => g.slug === slug)
  if (!grape) return STYLE_COLORS.unknown
  const scale = grape.color === "red" ? REDS : WHITES
  return scale[Math.min(grape.profile.body - 2, scale.length - 1)]
}
