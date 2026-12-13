import { CARDS, type DeckId, type StudyCard } from "./cards"
import { isDue, type CardState } from "./srs"
import { shuffle } from "@/lib/shuffle"

type Cards = Record<string, CardState>

export const SESSION_SIZE = 15
export const NEW_PER_SESSION = 6
/** Too few answers say little about what someone knows. */
const MIN_ANSWERS = 3
const WEAK_BELOW = 0.8

export function dueCards(states: Cards, today: string, cards = CARDS): StudyCard[] {
  return cards.filter((c) => isDue(states[c.id], today)).sort((a, b) => states[a.id].due.localeCompare(states[b.id].due))
}

/** Due cards first (oldest first), then a few new ones, finished lessons first. */
export function buildSession(
  states: Cards,
  stamps: string[],
  today: string,
  filter: { deck?: DeckId; topic?: string } = {},
): StudyCard[] {
  const pool = CARDS.filter((c) => (!filter.deck || c.deck === filter.deck) && (!filter.topic || c.topic === filter.topic))
  const due = dueCards(states, today, pool).slice(0, SESSION_SIZE)
  const learned = new Set(stamps)
  const unseen = shuffle(pool.filter((c) => !states[c.id]), today)
  const fresh = [...unseen.filter((c) => c.stampId && learned.has(c.stampId)), ...unseen.filter((c) => !c.stampId || !learned.has(c.stampId))]
  const session = [...due, ...fresh.slice(0, Math.min(NEW_PER_SESSION, SESSION_SIZE - due.length))]

  // Asked to practise one topic with nothing due or new: go over it anyway.
  if (session.length === 0 && filter.topic) return shuffle(pool, today).slice(0, SESSION_SIZE)
  return session
}

export interface TopicScore {
  topic: string
  href: string
  right: number
  total: number
}

/** Topics answered at least a few times, weakest first. */
export function weakTopics(states: Cards): TopicScore[] {
  const topics = new Map<string, TopicScore>()
  for (const card of CARDS) {
    const s = states[card.id]
    if (!s) continue
    const t = topics.get(card.topic) ?? { topic: card.topic, href: card.href.split("#")[0], right: 0, total: 0 }
    t.right += s.right
    t.total += s.right + s.wrong
    topics.set(card.topic, t)
  }
  return [...topics.values()]
    .filter((t) => t.total >= MIN_ANSWERS && t.right / t.total < WEAK_BELOW)
    .sort((a, b) => a.right / a.total - b.right / b.total || b.total - a.total)
}
