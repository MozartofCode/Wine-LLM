import type { Tasting, Trait } from "@/lib/cellar"
import type { WineCategory } from "@/lib/wine-visual"

export type PourStyle = Exclude<WineCategory, "unknown">

export const POUR_STYLES: { id: PourStyle; label: string }[] = [
  { id: "red", label: "Red" },
  { id: "white", label: "White" },
  { id: "rose", label: "Rosé" },
  { id: "sparkling", label: "Sparkling" },
  { id: "dessert", label: "Sweet or fortified" },
]

/** Pale, medium, deep. */
export const DEPTHS: Record<PourStyle, [string, string, string]> = {
  red: ["#B4405A", "#7A1836", "#3E091C"],
  white: ["#F2EBC0", "#E3CE72", "#CFA53F"],
  rose: ["#F6D3C8", "#EBA08F", "#D8705F"],
  sparkling: ["#F6EFC9", "#EFE0A0", "#DDBF62"],
  dessert: ["#E0B05A", "#B8702B", "#6E3413"],
}
export const DEPTH_NAMES = ["Pale", "Medium", "Deep"]

export interface AromaFamily {
  name: string
  aromas: string[]
}

const FLOWERS_AND_HERBS_RED = { name: "Flowers and herbs", aromas: ["rose", "violet", "dried herbs", "mint"] }
const RED_AROMAS: AromaFamily[] = [
  { name: "Red fruit", aromas: ["strawberry", "raspberry", "cherry"] },
  { name: "Dark fruit", aromas: ["blackberry", "black currant", "plum"] },
  FLOWERS_AND_HERBS_RED,
  { name: "Spice and wood", aromas: ["black pepper", "vanilla", "cedar", "tobacco", "chocolate"] },
  { name: "Earth and age", aromas: ["mushroom", "leather", "dried fig", "smoke"] },
]
const WHITE_AROMAS: AromaFamily[] = [
  { name: "Citrus", aromas: ["lemon", "lime", "grapefruit"] },
  { name: "Apple, pear and peach", aromas: ["apple", "pear", "peach", "quince"] },
  { name: "Tropical fruit", aromas: ["pineapple", "mango", "passion fruit"] },
  { name: "Flowers and herbs", aromas: ["honeysuckle", "chamomile", "cut grass"] },
  { name: "Butter, nuts and honey", aromas: ["butter", "vanilla", "almond", "honey", "bread"] },
  { name: "Stone and petrol", aromas: ["flint", "petrol"] },
]

/** Smells to choose from, in the words the lessons use. */
export function aromasFor(style: PourStyle): AromaFamily[] {
  if (style === "red") return RED_AROMAS
  if (style === "rose") return [RED_AROMAS[0], WHITE_AROMAS[0], WHITE_AROMAS[1], WHITE_AROMAS[3]]
  if (style === "dessert") return [...WHITE_AROMAS.slice(0, 5), RED_AROMAS[1], RED_AROMAS[4]]
  return WHITE_AROMAS
}

export const SIPS: { trait: Trait; name: string; how: string; low: string; high: string }[] = [
  { trait: "sweetness", name: "Sweetness", how: "Can you taste any sugar, or none at all?", low: "Bone dry", high: "Sweet" },
  { trait: "acidity", name: "Acidity", how: "Does your mouth water, like after a green apple?", low: "Soft", high: "Mouthwatering" },
  { trait: "tannin", name: "Tannin", how: "Do your gums feel dry, like after strong black tea?", low: "Smooth", high: "Grippy" },
  { trait: "body", name: "Body", how: "How heavy is it: skim milk, whole milk or cream?", low: "Light", high: "Full" },
]

/** Tannin comes from grape skins, so it is asked only for reds. */
export const sipsFor = (style: PourStyle) => SIPS.filter((s) => s.trait !== "tannin" || style === "red")

export function glassColor(t: Pick<Tasting, "style" | "depth">): string {
  return t.style === "unknown" ? "#A9B5AD" : DEPTHS[t.style][(t.depth ?? 2) - 1]
}

const MORE: Record<Trait, [less: string, more: string]> = {
  sweetness: ["drier", "sweeter"],
  acidity: ["softer", "crisper"],
  tannin: ["smoother", "grippier"],
  body: ["lighter", "fuller"],
}

/** How this glass differs from the grape's usual profile. A gap of one step is just taste. */
export function comparedWith(t: Tasting, usual: Record<Trait, number>): { described: number; differences: string[] } {
  const sips = t.style === "unknown" ? [] : sipsFor(t.style).filter((s) => t[s.trait] != null)
  return {
    described: sips.length,
    differences: sips.flatMap(({ trait }) => {
      const gap = t[trait]! - usual[trait]
      return Math.abs(gap) >= 2 ? [MORE[trait][gap > 0 ? 1 : 0]] : []
    }),
  }
}
