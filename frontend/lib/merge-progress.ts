import type { FlightDay, Progress } from "@/lib/progress"

/** Both lists, each thing once. Where both have it, the first list's copy wins. */
function union<T>(a: T[], b: T[], id: (x: T) => unknown): T[] {
  const known = new Set(a.map(id))
  return [...a, ...b.filter((x) => !known.has(id(x)))]
}

const byDay = <T extends { at: string }>(list: T[]) => [...list].sort((x, y) => x.at.localeCompare(y.at))

function mergeFlight(a: FlightDay | null, b: FlightDay | null): FlightDay | null {
  if (!a || !b) return a ?? b
  if (a.day !== b.day) return a.day > b.day ? a : b
  return { day: a.day, lesson: a.lesson || b.lesson, cards: Math.max(a.cards, b.cards), play: a.play || b.play }
}

/** Puts together what two devices did apart. Nothing anyone did gets lost. */
export function mergeProgress(mine: Progress, theirs: Progress): Progress {
  const tastings = byDay(union(mine.tastings, theirs.tastings, (t) => t.id))
  const tasted = new Set(tastings.map((t) => t.wineId))
  const games = new Set([...Object.keys(mine.highScores), ...Object.keys(theirs.highScores)])
  const [older, newer] = (mine.streak.lastDay ?? "") >= (theirs.streak.lastDay ?? "") ? [theirs, mine] : [mine, theirs]
  const sameDay = older.streak.lastDay === newer.streak.lastDay

  const blind = { ...theirs.blind }
  for (const [key, result] of Object.entries(mine.blind)) {
    const other = blind[key]
    const keepOther = other && (other.done !== result.done ? other.done : other.guesses.length > result.guesses.length)
    if (!keepOther) blind[key] = result
  }
  const cards = { ...theirs.cards }
  for (const [id, card] of Object.entries(mine.cards)) {
    const other = cards[id]
    if (!other || card.right + card.wrong >= other.right + other.wrong) cards[id] = card
  }

  return {
    streak: {
      count: sameDay ? Math.max(mine.streak.count, theirs.streak.count) : newer.streak.count,
      best: Math.max(mine.streak.best, theirs.streak.best),
      lastDay: newer.streak.lastDay,
    },
    daysPlayed: [...new Set([...mine.daysPlayed, ...theirs.daysPlayed])].sort().slice(-400),
    blind,
    sipsRead: [...new Set([...mine.sipsRead, ...theirs.sipsRead])],
    stamps: [...new Set([...mine.stamps, ...theirs.stamps])],
    highScores: Object.fromEntries([...games].map((g) => [g, Math.max(mine.highScores[g] ?? 0, theirs.highScores[g] ?? 0)])),
    // A wine that one device has tasted is no longer one to try.
    saved: byDay(union(mine.saved, theirs.saved, (w) => w.id)).filter((w) => !tasted.has(w.id)),
    tastings,
    night: mine.night,
    nightsHosted: Math.max(mine.nightsHosted, theirs.nightsHosted),
    cards,
    flight: mergeFlight(mine.flight, theirs.flight),
    flights: [...new Set([...mine.flights, ...theirs.flights])].sort().slice(-400),
  }
}
