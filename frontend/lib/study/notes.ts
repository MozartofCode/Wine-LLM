import { GRAPES, type Grape } from "@/content/learn/grapes"
import { weakTopics } from "@/lib/study/session"
import type { CardState } from "@/lib/study/srs"

export type Trait = "body" | "acidity" | "tannin" | "sweetness"
export const LEVELS = ["Low", "Medium", "High"] as const
export type Level = (typeof LEVELS)[number]

export const grapeName = (g: Grape) => g.name.split(" /")[0]

export function level(value: number): Level {
  return value <= 2 ? "Low" : value === 3 ? "Medium" : "High"
}

/** Tannin says nothing about a white; sweetness says little about a dry red. */
export function traitsFor(color: Grape["color"]): Trait[] {
  return color === "red" ? ["body", "acidity", "tannin"] : ["body", "acidity", "sweetness"]
}

function distance(a: Grape, b: Grape): number {
  return (Object.keys(a.profile) as (keyof Grape["profile"])[]).reduce((sum, k) => sum + Math.abs(a.profile[k] - b.profile[k]), 0)
}

/** The grape plus the three same-color grapes most like it, in alphabetical order. */
export function lookalikes(grape: Grape): Grape[] {
  const closest = GRAPES.filter((g) => g !== grape && g.color === grape.color).sort((a, b) => distance(grape, a) - distance(grape, b))
  return [grape, ...closest.slice(0, 3)].sort((a, b) => a.name.localeCompare(b.name))
}

/** Half the time a weak grape, otherwise any grape but the last one. */
export function pickGrape(states: Record<string, CardState>, last: string | null, random = Math.random): Grape {
  const weak = new Set(weakTopics(states).map((t) => t.topic))
  const others = GRAPES.filter((g) => g.slug !== last)
  const weakGrapes = others.filter((g) => weak.has(grapeName(g)))
  const pool = weakGrapes.length > 0 && random() < 0.5 ? weakGrapes : others
  return pool[Math.floor(random() * pool.length)]
}
