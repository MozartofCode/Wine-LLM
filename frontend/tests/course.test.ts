import { describe, expect, it } from "vitest"
import { GRAPES } from "@/content/learn/grapes"
import { COURSE as ALL } from "@/lib/study/course"
import { nextLesson } from "@/lib/study/next-lesson"
import { PATH } from "@/lib/study/path"
import { lookalikes, pickGrape } from "@/lib/study/notes"

const COURSE = PATH.flatMap((s) => s.steps)

it("puts every lesson on the path exactly once", () => {
  expect(COURSE.map((c) => c.stampId).sort()).toEqual(ALL.map((c) => c.stampId).sort())
})

describe("continue where you left off", () => {
  it("starts at the beginning and moves on after the latest lesson", () => {
    expect(nextLesson([])).toBe(COURSE[0])
    expect(nextLesson([COURSE[4].stampId])).toBe(COURSE[5])
    expect(nextLesson([COURSE[5].stampId, COURSE[4].stampId])).toBe(COURSE[6])
  })

  it("goes back for skipped lessons, then finishes", () => {
    const all = COURSE.map((c) => c.stampId)
    expect(nextLesson(all.slice(1))).toBe(COURSE[0])
    expect(nextLesson(all)).toBeNull()
  })
})

describe("note practice", () => {
  it("offers four grapes of the same color, including the answer", () => {
    for (const g of GRAPES) {
      const options = lookalikes(g)
      expect(new Set(options).size).toBe(4)
      expect(options).toContain(g)
      expect(options.every((o) => o.color === g.color)).toBe(true)
    }
  })

  it("leans towards weak grapes and never repeats the last one", () => {
    const states = { "grape:merlot:aromas": { box: 0, due: "2026-01-01", right: 0, wrong: 4 } }
    expect(pickGrape(states, null, () => 0.1).slug).toBe("merlot")
    expect(pickGrape(states, "merlot", () => 0.1).slug).not.toBe("merlot")
  })
})
