// Spaced repetition (a Leitner system): every right answer moves a card to a
// longer interval, a wrong one sends it back to the start.

export type Grade = "again" | "good" | "easy"

export interface CardState {
  /** Index into INTERVALS of the last interval given. */
  box: number
  /** Local day (YYYY-MM-DD) the card should come back. */
  due: string
  right: number
  wrong: number
}

/** Days until the next review. A card answered wrong is due again the same day. */
export const INTERVALS = [0, 1, 3, 7, 16, 35, 90]

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

export function review(state: CardState | undefined, grade: Grade, today: string): CardState {
  const prev = state ?? { box: 0, due: today, right: 0, wrong: 0 }
  if (grade === "again") return { ...prev, box: 0, due: today, wrong: prev.wrong + 1 }

  // Practising ahead of time counts as practice but doesn't stretch the interval.
  const early = state != null && state.due > today
  const step = early ? 0 : grade === "easy" ? 2 : 1
  const box = Math.min(prev.box + step, INTERVALS.length - 1)
  return { box, due: early ? prev.due : addDays(today, INTERVALS[box]), right: prev.right + 1, wrong: prev.wrong }
}

export function isDue(state: CardState | undefined, today: string): boolean {
  return state != null && state.due <= today
}

/** Keeps only well-formed cards, since progress can arrive from a pasted link. */
export function cleanCards(raw: unknown): Record<string, CardState> {
  if (typeof raw !== "object" || raw == null || Array.isArray(raw)) return {}
  const count = (n: unknown) => (typeof n === "number" && Number.isInteger(n) && n >= 0 ? n : 0)
  return Object.fromEntries(
    Object.entries(raw as Record<string, Partial<CardState> | null>)
      .filter(([, c]) => c != null && typeof c.due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c.due))
      .map(([id, c]) => [
        id,
        { box: Math.min(count(c!.box), INTERVALS.length - 1), due: c!.due!, right: count(c!.right), wrong: count(c!.wrong) },
      ]),
  )
}
