import { describe, expect, it } from "vitest"
import { GRAPE_LESSONS } from "@/content/learn/grapes"
import { shuffle, shuffleOptions } from "@/lib/shuffle"
import { CARDS } from "@/lib/study/cards"
import { NEW_PER_SESSION, SESSION_SIZE, buildSession, dueCards, weakTopics } from "@/lib/study/session"
import { INTERVALS, addDays, cleanCards, review, type CardState } from "@/lib/study/srs"

const today = "2026-03-01"
const state = (over: Partial<CardState> = {}): CardState => ({ box: 1, due: today, right: 1, wrong: 0, ...over })

describe("spaced repetition", () => {
  it("crosses month and leap-year boundaries", () => {
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01")
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29")
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
  })

  it("waits longer after each right answer, up to the last interval", () => {
    let s: CardState | undefined
    let day = today
    const gaps: number[] = []
    for (let i = 0; i < 8; i++) {
      s = review(s, "good", day)
      gaps.push((Date.parse(s.due) - Date.parse(day)) / 86_400_000)
      day = s.due
    }
    expect(gaps).toEqual([1, 3, 7, 16, 35, 90, 90, 90])
  })

  it("sends a wrong answer back to the start, due the same day", () => {
    expect(review(state({ box: 5 }), "again", today)).toEqual({ box: 0, due: today, right: 1, wrong: 1 })
  })

  it("skips an interval for easy cards", () => {
    expect(review(undefined, "easy", today).due).toBe(addDays(today, INTERVALS[2]))
  })

  it("does not stretch the interval when practising early", () => {
    const early = state({ box: 3, due: "2026-03-05" })
    expect(review(early, "good", today)).toEqual({ ...early, right: 2 })
  })

  it("drops malformed cards from an imported link", () => {
    expect(cleanCards({ ok: state(), noDue: { box: 1 }, nothing: null, wild: { box: 99, due: today, right: -1, wrong: "x" } })).toEqual({
      ok: state(),
      wild: { box: INTERVALS.length - 1, due: today, right: 0, wrong: 0 },
    })
    expect(cleanCards("nope")).toEqual({})
  })
})

describe("study cards", () => {
  it("have unique ids and an answer", () => {
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(CARDS.length)
    expect(CARDS.every((c) => c.prompt && c.answer && c.href.startsWith("/learn"))).toBe(true)
  })
})

describe("sessions", () => {
  it("put due cards first, oldest first, then a few new ones", () => {
    const [a, b, c] = CARDS
    const states = { [a.id]: state({ due: "2026-02-20" }), [b.id]: state({ due: "2026-02-10" }), [c.id]: state({ due: "2026-04-01" }) }
    const session = buildSession(states, [], today)
    expect(session.slice(0, 2).map((x) => x.id)).toEqual([b.id, a.id])
    expect(session).toHaveLength(2 + NEW_PER_SESSION)
    expect(session.map((x) => x.id)).not.toContain(c.id)
  })

  it("never exceed the session size", () => {
    const states = Object.fromEntries(CARDS.map((c) => [c.id, state()]))
    expect(buildSession(states, [], today)).toHaveLength(SESSION_SIZE)
    expect(dueCards(states, today)).toHaveLength(CARDS.length)
  })

  it("introduce cards from finished lessons before others", () => {
    const stampId = CARDS.find((c) => c.stampId)!.stampId!
    expect(buildSession({}, [stampId], today)[0].stampId).toBe(stampId)
  })

  it("still offer practice for a topic that is up to date", () => {
    const merlot = CARDS.filter((c) => c.topic === "Merlot")
    const states = Object.fromEntries(merlot.map((c) => [c.id, state({ due: "2026-05-01" })]))
    expect(buildSession(states, [], today, { topic: "Merlot" })).toHaveLength(merlot.length)
  })
})

describe("weak areas", () => {
  const card = (topic: string) => CARDS.find((c) => c.topic === topic)!.id

  it("need a few answers and rank the weakest first", () => {
    const states = {
      [card("Merlot")]: state({ right: 2, wrong: 2 }),
      [card("Nebbiolo")]: state({ right: 0, wrong: 3 }),
      [card("Malbec")]: state({ right: 0, wrong: 2 }),
      [card("Riesling")]: state({ right: 9, wrong: 1 }),
    }
    expect(weakTopics(states).map((t) => t.topic)).toEqual(["Nebbiolo", "Merlot"])
  })
})

describe("quiz options", () => {
  it("keep every option and leave scales in order", () => {
    const options = ["a", "b", "c", "d"]
    expect([...shuffle(options, "x")].sort()).toEqual(options)
    expect(shuffle(options, "x")).toEqual(shuffle(options, "x"))
    expect(shuffleOptions(["Low", "Medium", "High"], "x")).toEqual(["Low", "Medium", "High"])
  })

  it("spread the right answer over all four positions", () => {
    const positions = [0, 0, 0, 0]
    for (const c of CARDS) {
      if (c.question?.options.length !== 4) continue
      positions[shuffleOptions(c.question.options, c.question.q).indexOf(c.answer)]++
    }
    const total = positions.reduce((a, b) => a + b)
    for (const n of positions) expect(n / total).toBeGreaterThan(0.12)
  })

  it("give grape questions four different, single-answer options", () => {
    for (const lesson of GRAPE_LESSONS) {
      for (const q of lesson.quiz) expect(new Set(q.options).size).toBe(q.options.length)
      expect(lesson.quiz[0].options).toHaveLength(4)
    }
  })
})
