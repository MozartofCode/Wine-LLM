import { describe, expect, it } from "vitest"
import { flightView, weekOf } from "@/lib/flight"
import { mergeProgress } from "@/lib/merge-progress"
import { withDefaults, type Progress } from "@/lib/progress"
import { BADGES, POINTS, pointsFor } from "@/lib/rewards"
import { PATH } from "@/lib/study/path"

const DAY = "2026-12-17" // a Thursday
const blank = () => withDefaults(null)
const with_ = (over: Partial<Progress>) => ({ ...blank(), ...over })

describe("today's flight", () => {
  it("starts with the first lesson, cards and a game, none done", () => {
    const v = flightView(blank(), DAY)
    expect(v.parts.map((p) => p.id)).toEqual(["lesson", "cards", "play"])
    expect(v.done).toBe(0)
    expect(v.next?.href).toBe(PATH[0].steps[0].href)
  })

  it("ignores a flight from another day", () => {
    const v = flightView(with_({ flight: { day: "2026-12-16", lesson: true, cards: 5, play: true } }), DAY)
    expect(v.done).toBe(0)
  })

  it("counts the cards part at five cards", () => {
    expect(flightView(with_({ flight: { day: DAY, lesson: false, cards: 4, play: false } }), DAY).parts[1].done).toBe(false)
    expect(flightView(with_({ flight: { day: DAY, lesson: false, cards: 5, play: false } }), DAY).parts[1].done).toBe(true)
  })

  it("is finished when all three are done", () => {
    const v = flightView(with_({ flight: { day: DAY, lesson: true, cards: 5, play: true } }), DAY)
    expect(v.finished).toBe(true)
    expect(v.next).toBeNull()
  })

  it("offers a lesson to retake once the course is finished", () => {
    const stamps = PATH.flatMap((s) => s.steps.map((l) => l.stampId))
    const v = flightView(with_({ stamps }), DAY)
    expect(v.parts[0].about).toBe("Retake a lesson check")
    expect(v.parts[0].href).toMatch(/^\/learn\//)
  })
})

describe("the week", () => {
  it("runs Monday to Sunday and marks today", () => {
    const week = weekOf(["2026-12-14", "2026-12-16"], DAY)
    expect(week.map((d) => d.key)[0]).toBe("2026-12-14")
    expect(week.map((d) => d.played)).toEqual([true, false, true, false, false, false, false])
    expect(week.findIndex((d) => d.isToday)).toBe(3)
    expect(week[4].ahead).toBe(true)
  })
})

describe("flights in points, badges, saving and merging", () => {
  it("gives points for each finished flight", () => {
    expect(pointsFor(with_({ flights: [DAY] })) - pointsFor(blank())).toBe(POINTS.flight)
  })

  it("has a badge for the first flight", () => {
    const badge = BADGES.find((b) => b.id === "flight-1")!
    expect(badge.have(with_({ flights: [DAY] }))).toBe(1)
  })

  it("loads old progress that has no flight", () => {
    const p = withDefaults({ streak: { count: 1, best: 1, lastDay: DAY }, stamps: ["a"] })
    expect(p.flight).toBeNull()
    expect(p.flights).toEqual([])
  })

  it("drops a damaged flight", () => {
    expect(withDefaults({ flight: { day: 5 } }).flight).toBeNull()
    expect(withDefaults({ flight: { day: DAY, cards: -2, lesson: "yes" } }).flight).toEqual({ day: DAY, lesson: false, cards: 0, play: false })
  })

  it("joins the same day from two devices", () => {
    const a = with_({ flight: { day: DAY, lesson: true, cards: 2, play: false }, flights: ["2026-12-10"] })
    const b = with_({ flight: { day: DAY, lesson: false, cards: 5, play: true }, flights: ["2026-12-11"] })
    const m = mergeProgress(a, b)
    expect(m.flight).toEqual({ day: DAY, lesson: true, cards: 5, play: true })
    expect(m.flights).toEqual(["2026-12-10", "2026-12-11"])
  })

  it("keeps the later day when the days differ", () => {
    const a = with_({ flight: { day: "2026-12-16", lesson: true, cards: 5, play: true } })
    const b = with_({ flight: { day: DAY, lesson: false, cards: 1, play: false } })
    expect(mergeProgress(a, b).flight?.day).toBe(DAY)
  })
})
