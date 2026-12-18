import { TRACKS, trackStampIds } from "@/content/learn"
import type { Progress } from "@/lib/progress"

// Points and badges are worked out from progress that already exists, never
// stored, so they can't drift. Only learning earns points. Drinking never does:
// not logging a wine, not tasting one, not how many.

export const POINTS = { lesson: 20, rightCard: 2, blindPlayed: 5, blindSolved: 10, activeDay: 10, flight: 15, gamePoint: 2, gameCap: 40 }

export function pointsFor(p: Progress): number {
  const cards = Object.values(p.cards).reduce((n, c) => n + c.right, 0)
  const blind = Object.values(p.blind).filter((b) => b.done)
  const games = Object.values(p.highScores).reduce((n, best) => n + Math.min(best * POINTS.gamePoint, POINTS.gameCap), 0)
  return (
    p.stamps.length * POINTS.lesson +
    cards * POINTS.rightCard +
    blind.length * POINTS.blindPlayed +
    blind.filter((b) => b.solved).length * POINTS.blindSolved +
    p.daysPlayed.length * POINTS.activeDay +
    p.flights.length * POINTS.flight +
    games
  )
}

export const LEVELS = [
  { name: "Curious beginner", from: 0 },
  { name: "Label reader", from: 50 },
  { name: "Grape spotter", from: 150 },
  { name: "Note taker", from: 300 },
  { name: "Region hopper", from: 550 },
  { name: "Cellar hand", from: 900 },
  { name: "Blind taster", from: 1400 },
  { name: "Wine mentor", from: 2200 },
] as const

export interface LevelState {
  number: number
  name: string
  /** Null at the top level. */
  next: { name: string; pointsLeft: number } | null
  /** 0 to 1, how far through this level. */
  share: number
}

export function levelFor(points: number): LevelState {
  const index = LEVELS.findLastIndex((l) => points >= l.from)
  const level = LEVELS[index]
  const next = LEVELS[index + 1]
  return {
    number: index + 1,
    name: level.name,
    next: next ? { name: next.name, pointsLeft: next.from - points } : null,
    share: next ? (points - level.from) / (next.from - level.from) : 1,
  }
}

export interface Badge {
  id: string
  name: string
  how: string
  goal: number
  have: (p: Progress) => number
}

const KNOWN_BOX = 3 // the third right answer in a row: a card that waits a week

const blindSolved = (p: Progress) => Object.values(p.blind).filter((b) => b.solved)
const stampsIn = (ids: string[]) => (p: Progress) => ids.filter((id) => p.stamps.includes(id)).length

export const BADGES: Badge[] = [
  { id: "first-lesson", name: "First lesson", how: "Finish a lesson", goal: 1, have: (p) => p.stamps.length },
  ...TRACKS.map((t) => {
    const ids = trackStampIds(t.id)
    return { id: `track-${t.id}`, name: t.certificate, how: `Finish ${t.title}`, goal: ids.length, have: stampsIn(ids) }
  }),
  { id: "streak-3", name: "Three in a row", how: "Learn three days running", goal: 3, have: (p) => p.streak.best },
  { id: "streak-7", name: "A full week", how: "Learn seven days running", goal: 7, have: (p) => p.streak.best },
  { id: "streak-30", name: "Well aged", how: "Learn thirty days running", goal: 30, have: (p) => p.streak.best },
  { id: "flight-1", name: "Full flight", how: "Finish a day's flight", goal: 1, have: (p) => p.flights.length },
  { id: "flight-7", name: "Regular", how: "Finish seven flights", goal: 7, have: (p) => p.flights.length },
  { id: "flight-30", name: "House favorite", how: "Finish thirty flights", goal: 30, have: (p) => p.flights.length },
  { id: "blind-first", name: "One sniff", how: "Solve Guess the Grape on the first try", goal: 1, have: (p) => blindSolved(p).filter((b) => b.guesses.length === 1).length },
  { id: "blind-10", name: "Trained nose", how: "Solve ten daily puzzles", goal: 10, have: (p) => blindSolved(p).length },
  { id: "cards-50", name: "Good memory", how: "Know 50 review cards well", goal: 50, have: (p) => Object.values(p.cards).filter((c) => c.box >= KNOWN_BOX).length },
  { id: "match-16", name: "Matchmaker", how: "Score 16 in Grape Match", goal: 16, have: (p) => p.highScores["grape-match"] ?? 0 },
  { id: "map-8", name: "Good compass", how: "Score 8 in Map Drop", goal: 8, have: (p) => p.highScores["map-drop"] ?? 0 },
  { id: "price-10", name: "Price whisperer", how: "Get ten in a row in Higher or Lower", goal: 10, have: (p) => p.highScores["higher-lower"] ?? 0 },
  // One entry is enough: a badge for many would reward drinking more.
  { id: "journal", name: "In your own words", how: "Describe a wine in your journal", goal: 1, have: (p) => p.tastings.filter((t) => t.aromas.length > 0).length },
  { id: "host", name: "Good host", how: "Finish a Tasting Night", goal: 1, have: (p) => p.nightsHosted },
]

export function earnedBadges(p: Progress): Badge[] {
  return BADGES.filter((b) => b.have(p) >= b.goal)
}
