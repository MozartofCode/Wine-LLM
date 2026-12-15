import { GRAPES, type Grape } from "@/content/learn/grapes"
import { TRAITS, type Tasting, type Trait } from "@/lib/cellar"
import { grapeName } from "@/lib/study/notes"

/** Fewer rated wines than this say more about the evening than about your taste. */
export const MIN_LIKED = 3
const LIKED_FROM = 4

type Structure = Record<Trait, number | null>

const average = (ns: number[]) => ns.reduce((a, b) => a + b, 0) / ns.length

/** Average gap per trait that both sides know, or null if they share too few. */
export function structureGap(a: Structure, b: Structure): number | null {
  const gaps = TRAITS.flatMap((t) => (a[t] != null && b[t] != null ? [Math.abs(a[t] - b[t])] : []))
  return gaps.length >= 2 ? average(gaps) : null
}

const WORDS: Record<Trait, { low: string; high: string }> = {
  body: { low: "light-bodied", high: "full-bodied" },
  acidity: { low: "soft, low-acid", high: "crisp, high-acid" },
  tannin: { low: "smooth, low-tannin", high: "grippy, high-tannin" },
  sweetness: { low: "dry", high: "a little sweet" },
}

export interface TasteProfile {
  liked: number
  /** Average of what you wrote about the wines you liked; null when not described. */
  structure: Structure
  /** Clear leanings only, in plain words. */
  words: string[]
  color: "red" | "white" | null
  /** Smells that came up in more than one wine you liked, most common first. */
  aromas: string[]
  /** Course grapes closest to your taste that aren't in your journal. */
  tryNext: Grape[]
}

/** The course grape behind a catalog variety such as "Syrah" or "Shiraz". */
export function grapeOf(variety: string | null): Grape | undefined {
  if (!variety) return undefined
  const v = variety.toLowerCase()
  return GRAPES.find((g) => g.variety.toLowerCase() === v || g.name.toLowerCase().split(" / ").includes(v))
}

/** What you wrote, or the grape's usual structure where you wrote nothing. */
function structureOf(t: Tasting): Structure {
  const usual = grapeOf(t.variety)?.profile
  return Object.fromEntries(TRAITS.map((k) => [k, t[k] ?? (k === "tannin" && t.style !== "red" ? null : (usual?.[k] ?? null))])) as Structure
}

/** Null until enough wines are rated 4 or 5. */
export function tasteProfile(tastings: Tasting[]): TasteProfile | null {
  const liked = tastings.filter((t) => (t.rating ?? 0) >= LIKED_FROM)
  if (liked.length < MIN_LIKED) return null

  const structures = liked.map(structureOf)
  const structure = Object.fromEntries(
    TRAITS.map((k) => {
      const known = structures.flatMap((s) => (s[k] != null ? [s[k]] : []))
      return [k, known.length >= 2 ? average(known) : null]
    }),
  ) as Structure

  const reds = liked.filter((t) => t.style === "red").length
  const whites = liked.filter((t) => t.style === "white").length
  const color = reds >= liked.length * 0.7 ? "red" : whites >= liked.length * 0.7 ? "white" : null

  const words = TRAITS.flatMap((k) => {
    const v = structure[k]
    if (v == null) return []
    // Most wine is dry, so "dry" says little unless it is nearly always so.
    if (v <= (k === "sweetness" ? 1.5 : 2.4)) return [WORDS[k].low]
    if (v >= (k === "sweetness" ? 2.5 : 3.6)) return [WORDS[k].high]
    return []
  })

  const counts = new Map<string, number>()
  liked.forEach((t) => new Set(t.aromas).forEach((a) => counts.set(a, (counts.get(a) ?? 0) + 1)))
  const aromas = [...counts].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).map(([a]) => a).slice(0, 5)

  const tasted = new Set(tastings.map((t) => grapeOf(t.variety)?.slug))
  const tryNext = GRAPES.filter((g) => !tasted.has(g.slug) && (!color || g.color === color))
    .flatMap((g) => {
      const gap = structureGap(structure, g.profile)
      return gap == null ? [] : [{ g, gap }]
    })
    .sort((a, b) => a.gap - b.gap)
    .slice(0, 3)
    .map((x) => x.g)

  return { liked: liked.length, structure, words, color, aromas, tryNext }
}

/** A question for the sommelier that carries your taste. Sent only when you press it. */
export function tastePrompt(p: TasteProfile, budget = 25): string {
  const kind = p.color ? `${p.color} wines` : "wines"
  const traits = p.words.length > 0 ? ` that are ${p.words.join(", ")}` : ""
  const names = p.tryNext.slice(0, 2).map(grapeName)
  const next = names.length > 0 ? ` I haven't tried ${names.join(" or ")} yet.` : ""
  return `I like ${kind}${traits}.${next} What should I try next under $${budget}?`
}

export interface GrapeMatch {
  grape: Grape
  /** Aromas you picked that this grape is known for. */
  shared: string[]
}

const words = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2)

/** Does "cherry" fit "black cherry"? Compares the last word, the fruit itself. */
export function sameAroma(a: string, b: string): boolean {
  const [x, y] = [words(a).at(-1), words(b).at(-1)]
  return x != null && x === y
}

/** Course grapes whose usual profile looks most like this glass. */
export function closestGrapes(t: Tasting, count = 3): GrapeMatch[] {
  if (t.style !== "red" && t.style !== "white") return []
  const structure: Structure = t.style === "red" ? t : { ...t, tannin: null }
  return GRAPES.filter((g) => g.color === t.style)
    .flatMap((grape) => {
      const gap = structureGap(structure, grape.profile)
      if (gap == null) return []
      const shared = grape.aromas.filter((a) => t.aromas.some((mine) => sameAroma(mine, a)))
      return [{ grape, shared, score: gap - shared.length * 0.35 }]
    })
    .sort((a, b) => a.score - b.score)
    .slice(0, count)
    .map(({ grape, shared }) => ({ grape, shared }))
}
