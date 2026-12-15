import { describe, expect, it } from "vitest"
import { cleanSaved, cleanTastings, newTasting, tastingFromWine, type Tasting } from "@/lib/cellar"
import { withDefaults } from "@/lib/progress"
import { BADGES, LEVELS, earnedBadges, levelFor, pointsFor } from "@/lib/rewards"
import { aromasFor, comparedWith, POUR_STYLES } from "@/lib/taste-guide"
import { closestGrapes, grapeOf, sameAroma, tasteProfile, tastePrompt } from "@/lib/taste-profile"
import { lessonsBehind } from "@/lib/learn/behind-answer"
import { GRAPES } from "@/content/learn/grapes"

const day = "2026-03-01"
let n = 0
const glass = (over: Partial<Tasting> = {}) => newTasting(day, { id: `t${n++}`, name: "A wine", style: "red", ...over })

describe("progress from older versions, links and files", () => {
  it("keeps everything from before the cellar existed", () => {
    const p = withDefaults({
      streak: { count: 2, best: 4, lastDay: day },
      daysPlayed: [day],
      stamps: ["lesson:taste/aromas"],
      tried: [{ id: 7, title: "Some Merlot", country: "France", variety: "Merlot", at: day }],
    })
    expect(p.streak.best).toBe(4)
    expect(p.tastings).toMatchObject([{ wineId: 7, name: "Some Merlot", style: "red", at: day, rating: null }])
    // Loading it a second time must not log the wine twice.
    expect(withDefaults(JSON.parse(JSON.stringify(p))).tastings).toEqual(p.tastings)
  })

  it("survives anything at all", () => {
    for (const bad of [null, 5, "x", [], { streak: 3, stamps: "no", blind: [1], highScores: { a: "b" }, tastings: {}, saved: [null, 4], night: { theme: "reds" }, cards: 1 }]) {
      const p = withDefaults(bad)
      expect(pointsFor(p)).toBe(0)
      expect(earnedBadges(p)).toEqual([])
      expect(p.night).toBeNull()
    }
  })

  it("drops broken entries and limits long text", () => {
    expect(cleanSaved([{ id: 1, title: "Ok", at: day }, { id: "2", title: "No id", at: day }, { id: 3, title: "No day" }]).map((w) => w.id)).toEqual([1])
    const [t] = cleanTastings([{ id: "a", at: day, name: "x".repeat(999), note: "y".repeat(9999), rating: 9, body: 3, aromas: ["plum", 4], style: "blue" }, { id: "a", at: day }])
    expect(t).toMatchObject({ rating: null, body: 3, aromas: ["plum"], style: "unknown" })
    expect(t.name.length).toBeLessThan(200)
    expect(t.note.length).toBeLessThan(1000)
  })
})

describe("points", () => {
  const empty = withDefaults({})

  it("come from learning, never from drinking", () => {
    const drinker = { ...empty, tastings: Array.from({ length: 50 }, () => glass({ rating: 5 })), nightsHosted: 9 }
    expect(pointsFor(drinker)).toBe(0)
    expect(pointsFor({ ...empty, stamps: ["a", "b"] })).toBe(40)
  })

  it("no badge asks for more than one wine or one night", () => {
    const one = { ...empty, tastings: [glass({ aromas: ["plum"] })], nightsHosted: 1 }
    const many = { ...empty, tastings: Array.from({ length: 50 }, () => glass({ aromas: ["plum"] })), nightsHosted: 50 }
    expect(earnedBadges(many)).toEqual(earnedBadges(one))
  })

  it("levels rise in order and the top one has no next", () => {
    expect(LEVELS.map((l) => l.from)).toEqual([...LEVELS.map((l) => l.from)].sort((a, b) => a - b))
    expect(levelFor(0)).toMatchObject({ number: 1, share: 0, next: { pointsLeft: 50 } })
    expect(levelFor(49).number).toBe(1)
    expect(levelFor(50).number).toBe(2)
    expect(levelFor(1e6)).toMatchObject({ number: LEVELS.length, next: null, share: 1 })
  })

  it("badges have unique ids and can't be earned for nothing", () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length)
    expect(BADGES.every((b) => b.goal > 0)).toBe(true)
  })
})

describe("taste profile", () => {
  it("waits for three liked wines", () => {
    expect(tasteProfile([glass({ rating: 5 }), glass({ rating: 4 }), glass({ rating: 3 })])).toBeNull()
  })

  it("describes what liked wines share and suggests grapes not tasted yet", () => {
    const bold = { body: 5, acidity: 3, tannin: 5, sweetness: 1, aromas: ["plum"] }
    const p = tasteProfile([
      glass({ ...bold, rating: 5, variety: "Cabernet Sauvignon" }),
      glass({ ...bold, rating: 4 }),
      glass({ ...bold, rating: 4 }),
      glass({ body: 1, acidity: 5, tannin: 1, rating: 1 }),
    ])!
    expect(p).toMatchObject({ liked: 3, color: "red", aromas: ["plum"] })
    expect(p.words).toEqual(["full-bodied", "grippy, high-tannin", "dry"])
    expect(p.tryNext.map((g) => g.slug)).not.toContain("cabernet-sauvignon")
    expect(p.tryNext.every((g) => g.color === "red")).toBe(true)
    expect(tastePrompt(p).length).toBeLessThan(600)
  })

  it("falls back on the grape's usual structure, and says nothing it doesn't know", () => {
    const usual = tasteProfile([0, 1, 2].map(() => glass({ rating: 5, variety: "Pinot Noir" })))!
    expect(usual.structure.body).toBe(2)
    const unknown = tasteProfile([0, 1, 2].map(() => glass({ rating: 5 })))!
    expect(unknown.structure).toEqual({ body: null, acidity: null, tannin: null, sweetness: null })
    expect(unknown.words).toEqual([])
    expect(unknown.tryNext).toEqual([])
  })
})

describe("the tasting guide", () => {
  it("recognizes every course grape from its own profile and smells", () => {
    for (const g of GRAPES) {
      const t = glass({ style: g.color, ...g.profile, aromas: g.aromas })
      expect(closestGrapes(t)[0].grape.slug).toBe(g.slug)
    }
  })

  it("doesn't guess from too little, or for wines the course has no profile for", () => {
    expect(closestGrapes(glass({ body: 3 }))).toEqual([])
    expect(closestGrapes(glass({ style: "sparkling", body: 3, acidity: 3 }))).toEqual([])
  })

  it("offers smells without repeats for every color", () => {
    for (const { id } of POUR_STYLES) {
      const all = aromasFor(id).flatMap((f) => f.aromas)
      expect(new Set(all).size).toBe(all.length)
    }
  })

  it("matches the same fruit under another name", () => {
    expect(sameAroma("cherry", "sour cherry")).toBe(true)
    expect(sameAroma("plum", "cherry")).toBe(false)
  })

  it("mentions only clear differences from the usual grape", () => {
    const usual = { body: 3, acidity: 3, tannin: 3, sweetness: 1 }
    expect(comparedWith(glass({ body: 5, acidity: 4, tannin: 1 }), usual)).toEqual({ described: 3, differences: ["smoother", "fuller"] })
    expect(comparedWith(glass(), usual).described).toBe(0)
  })

  it("knows a grape by either name", () => {
    expect(grapeOf("Shiraz")?.slug).toBe("syrah")
    expect(grapeOf("Bordeaux-style Red Blend")).toBeUndefined()
    expect(tastingFromWine({ id: 1, title: "x", country: null, variety: "Riesling" }, day).style).toBe("white")
  })
})

describe("lessons behind an answer", () => {
  it("links words and grapes in the question first, then suggested grapes", () => {
    expect(lessonsBehind("What is tannin?", []).map((l) => l.name)).toEqual(["Tannin"])
    expect(lessonsBehind("Is Merlot softer?", [{ variety: "Malbec" }, { variety: "Merlot" }]).map((l) => l.name)).toEqual(["Merlot", "Malbec"])
    expect(lessonsBehind("I was born in the second week", [])).toEqual([]) // not "Sec"
  })
})
