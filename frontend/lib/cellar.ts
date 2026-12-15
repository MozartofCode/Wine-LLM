import { getWineCategory, type WineCategory } from "@/lib/wine-visual"

/** What we keep about a catalog wine, enough to show it without the server. */
export interface WineRef {
  id: number
  title: string
  country: string | null
  variety: string | null
  price?: number | null
}

export interface SavedWine extends WineRef {
  at: string
}

export const TRAITS = ["body", "acidity", "tannin", "sweetness"] as const
export type Trait = (typeof TRAITS)[number]

/** One journal entry. Anything the taster skipped is null. */
export interface Tasting extends Record<Trait, number | null> {
  id: string
  at: string
  /** Set when the wine is in our catalog. */
  wineId: number | null
  name: string
  variety: string | null
  country: string | null
  style: WineCategory
  /** How deep the color looks: 1 pale, 2 medium, 3 deep. */
  depth: number | null
  aromas: string[]
  /** 1 to 5. */
  rating: number | null
  note: string
}

export const MAX_SAVED = 300
export const MAX_TASTINGS = 500
export const MAX_NAME = 120
export const MAX_NOTE = 500

const STYLES: WineCategory[] = ["red", "white", "rose", "sparkling", "dessert", "unknown"]

export function newTasting(today: string, over: Partial<Tasting> = {}): Tasting {
  return {
    id: crypto.randomUUID(),
    at: today,
    wineId: null,
    name: "",
    variety: null,
    country: null,
    style: "unknown",
    depth: null,
    body: null,
    acidity: null,
    tannin: null,
    sweetness: null,
    aromas: [],
    rating: null,
    note: "",
    ...over,
  }
}

export function tastingFromWine(wine: WineRef, today: string): Tasting {
  return newTasting(today, {
    wineId: wine.id,
    name: wine.title,
    variety: wine.variety,
    country: wine.country,
    style: getWineCategory(wine.variety),
  })
}

// Progress can arrive from a pasted link or a backup file, so nothing in it is trusted.

type Raw = Record<string, unknown>
const isRaw = (v: unknown): v is Raw => typeof v === "object" && v != null && !Array.isArray(v)
export const list = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter(isRaw) : [])
export const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "")
const textOrNull = (v: unknown) => text(v, MAX_NAME) || null
export const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)
const wineId = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null)
export const scale = (v: unknown, max = 5) => (typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= max ? v : null)

export function cleanSaved(raw: unknown): SavedWine[] {
  return list(raw)
    .filter((w) => wineId(w.id) != null && isDay(w.at) && text(w.title, MAX_NAME))
    .map((w) => ({
      id: w.id as number,
      title: text(w.title, MAX_NAME),
      country: textOrNull(w.country),
      variety: textOrNull(w.variety),
      price: typeof w.price === "number" && w.price >= 0 ? w.price : null,
      at: w.at as string,
    }))
    .slice(-MAX_SAVED)
}

export function cleanTastings(raw: unknown): Tasting[] {
  const seen = new Set<string>()
  return list(raw)
    .filter((t) => {
      const id = text(t.id, 64)
      if (!id || seen.has(id) || !isDay(t.at)) return false
      seen.add(id)
      return true
    })
    .map((t) => ({
      id: text(t.id, 64),
      at: t.at as string,
      wineId: wineId(t.wineId),
      name: text(t.name, MAX_NAME) || "Unnamed wine",
      variety: textOrNull(t.variety),
      country: textOrNull(t.country),
      style: STYLES.includes(t.style as WineCategory) ? (t.style as WineCategory) : "unknown",
      depth: scale(t.depth, 3),
      body: scale(t.body),
      acidity: scale(t.acidity),
      tannin: scale(t.tannin),
      sweetness: scale(t.sweetness),
      aromas: Array.isArray(t.aromas) ? t.aromas.filter((a): a is string => typeof a === "string").map((a) => a.slice(0, 40)).slice(0, 30) : [],
      rating: scale(t.rating),
      note: text(t.note, MAX_NOTE),
    }))
    .slice(-MAX_TASTINGS)
}

/** "I tried this" used to be a separate list; those wines become journal entries without notes. */
export function tastingsFromTried(raw: unknown): Tasting[] {
  return list(raw)
    .filter((w) => wineId(w.id) != null && isDay(w.at) && text(w.title, MAX_NAME))
    .map((w) => ({
      ...tastingFromWine(
        { id: w.id as number, title: text(w.title, MAX_NAME), country: textOrNull(w.country), variety: textOrNull(w.variety) },
        w.at as string,
      ),
      id: `tried-${w.id}`,
    }))
}
