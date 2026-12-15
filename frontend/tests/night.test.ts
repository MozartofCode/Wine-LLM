import { describe, expect, it } from "vitest"
import { BAGS, THEMES, bagResults, cleanNight, guestNames, nextTurn, nightItems, shareNight, standings, startNight, withAnswer, withGuess, type Night } from "@/lib/night"

const guests = ["Ana", "Ben"]
const fresh = () => ({ ...startNight("reds", 3, 25, guests), phase: "taste" as const })
const ids = nightItems(fresh()).map((i) => i.id)

/** Ana always picks the first grape, Ben is always right. */
function played(): Night {
  let n: Night = fresh()
  for (let t = nextTurn(n); t; t = nextTurn(n)) n = withGuess(n, t.bag, t.guest, { answer: t.guest === 0 ? ids[0] : ids[t.bag], rating: t.bag + 1 })
  ids.forEach((id, bag) => (n = withAnswer(n, bag, id)))
  return n
}

describe("tasting night", () => {
  it("has a bag for every bottle in every theme, with answers that can be told apart", () => {
    for (const t of THEMES) {
      expect(t.items.length).toBeLessThanOrEqual(BAGS.length)
      expect(new Set(t.items.map((i) => i.id)).size).toBe(t.items.length)
      expect(new Set(t.items.map((i) => i.label)).size).toBe(t.items.length)
    }
  })

  it("never plans more bottles than the theme has", () => {
    expect(startNight("price", 4, 25, guests).bottles).toBe(3)
  })

  it("lets everyone guess a bag before the next one", () => {
    let n: Night = fresh()
    const order: string[] = []
    for (let t = nextTurn(n); t; t = nextTurn(n)) {
      order.push(`${BAGS[t.bag]}${t.guest}`)
      n = withGuess(n, t.bag, t.guest, { answer: ids[0], rating: 3 })
    }
    expect(order).toEqual(["A0", "A1", "B0", "B1", "C0", "C1"])
    expect(n.phase).toBe("reveal")
  })

  it("keeps each bottle in one bag", () => {
    const n = withAnswer(withAnswer(fresh(), 0, ids[0]), 1, ids[0])
    expect(n.answers).toEqual([null, ids[0], null])
  })

  it("scores, ranks and shares the result", () => {
    const n = played()
    expect(standings(n)).toEqual([
      { name: "Ben", right: 3, place: 1 },
      { name: "Ana", right: 1, place: 2 },
    ])
    expect(bagResults(n).map((b) => [b.bag, b.average])).toEqual([["C", 3], ["B", 2], ["A", 1]])
    expect(bagResults(n)[2].guessedBy).toEqual(guests)
    expect(shareNight(n, "https://x.com/night")).toContain("Best palate: Ben, 3 of 3")
  })

  it("gives tied players the same place", () => {
    const n = { ...played(), answers: [null, null, null] }
    expect(standings(n).map((s) => s.place)).toEqual([1, 1])
  })

  it("tells two guests with the same name apart", () => {
    expect(guestNames([" Sam ", "", "sam", "Al"])).toEqual(["Sam", "sam 2", "Al"])
  })

  it("comes back unchanged after a refresh", () => {
    const done = { ...played(), phase: "results" as const }
    for (const n of [fresh(), played(), done]) expect(cleanNight(JSON.parse(JSON.stringify(n)))).toEqual(n)
  })

  it("repairs or drops a damaged night", () => {
    expect(cleanNight({ ...fresh(), theme: "beer" })).toBeNull()
    expect(cleanNight({ ...fresh(), guests: ["Ana"] })).toBeNull()
    expect(cleanNight({ ...fresh(), bottles: 99 })).toBeNull()
    expect(cleanNight({ ...fresh(), phase: "results" })?.phase).toBe("taste")
    expect(cleanNight({ ...fresh(), guesses: "x", answers: 4 })?.phase).toBe("taste")
  })
})
