import { GRAPES, type Grape } from "@/content/learn/grapes"
import { list, scale, text } from "@/lib/cellar"
import { grapeName } from "@/lib/study/notes"

// A blind tasting for friends who pass one phone around. Bottles go into bags
// and get shuffled before the app hears which is which, so the host plays too.

export interface NightItem {
  id: string
  /** What people guess, such as "Merlot" or "France". */
  label: string
  /** What to ask for in the shop. */
  buy: string
  /** How to recognize it. Left out where the course has nothing to say. */
  clue?: string
  variety: string
  country?: string
  priceMin?: number
  priceMax?: number
  color: Grape["color"]
  slug: string
}

export interface NightTheme {
  id: string
  name: string
  about: string
  /** What the group is guessing. */
  guess: "grape" | "country" | "price"
  /** The price theme sets its own prices. */
  usesBudget: boolean
  items: NightItem[]
}

const grape = (slug: string) => GRAPES.find((g) => g.slug === slug)!

function byGrape(slug: string): NightItem {
  const g = grape(slug)
  return {
    id: slug,
    label: grapeName(g),
    buy: `A ${grapeName(g)}`,
    clue: `Often smells of ${g.aromas.slice(0, 4).join(", ")}`,
    variety: g.variety,
    color: g.color,
    slug,
  }
}

function byCountry(slug: string, country: string, label = country, from = country): NightItem {
  const g = grape(slug)
  return { id: `${slug}-${country}`, label, buy: `A ${grapeName(g)} from ${from}`, variety: g.variety, country, color: g.color, slug }
}

function byPrice(slug: string, id: string, label: string, priceMin: number | undefined, priceMax: number | undefined): NightItem {
  const g = grape(slug)
  return { id, label, buy: `A ${grapeName(g)}, ${label.charAt(0).toLowerCase()}${label.slice(1)}`, variety: g.variety, priceMin, priceMax, color: g.color, slug }
}

export const THEMES: NightTheme[] = [
  {
    id: "reds",
    name: "Meet the reds",
    about: "Famous red grapes, lightest to boldest. The best first night.",
    guess: "grape",
    usesBudget: true,
    items: ["pinot-noir", "sangiovese", "cabernet-sauvignon", "malbec"].map(byGrape),
  },
  {
    id: "whites",
    name: "Meet the whites",
    about: "White grapes that taste nothing alike. Good for people who say they can't tell.",
    guess: "grape",
    usesBudget: true,
    items: ["sauvignon-blanc", "chardonnay", "riesling", "pinot-gris"].map(byGrape),
  },
  {
    id: "travel",
    name: "One grape, different homes",
    about: "All Pinot Noir. Guess which country each one comes from.",
    guess: "country",
    usesBudget: true,
    items: [
      byCountry("pinot-noir", "France"),
      byCountry("pinot-noir", "US", "United States", "the United States"),
      byCountry("pinot-noir", "New Zealand"),
      byCountry("pinot-noir", "Germany"),
    ],
  },
  {
    id: "price",
    name: "Cheap or fancy?",
    about: "All Cabernet Sauvignon. Can anyone taste the price?",
    guess: "price",
    usesBudget: false,
    items: [
      byPrice("cabernet-sauvignon", "p1", "Under $12", undefined, 12),
      byPrice("cabernet-sauvignon", "p2", "$20 to $25", 20, 25),
      byPrice("cabernet-sauvignon", "p3", "$35 to $45", 35, 45),
    ],
  },
]

export const getTheme = (id: string) => THEMES.find((t) => t.id === id)

export const BAGS = ["A", "B", "C", "D"] as const
export const BUDGETS = [15, 25, 40] as const
export const MIN_GUESTS = 2
export const MAX_GUESTS = 8
export const MIN_BOTTLES = 3
const NAME_MAX = 20

export type NightPhase = "shop" | "taste" | "reveal" | "results"
const PHASES: NightPhase[] = ["shop", "taste", "reveal", "results"]

export interface Guess {
  /** Item id. */
  answer: string
  rating: number
}

export interface Night {
  theme: string
  bottles: number
  budget: number
  guests: string[]
  phase: NightPhase
  /** guesses[bag][guest], both by position. */
  guesses: (Guess | null)[][]
  /** The item in each bag, by position, filled in at the reveal. */
  answers: (string | null)[]
}

export function nightItems(n: Pick<Night, "theme" | "bottles">): NightItem[] {
  return getTheme(n.theme)!.items.slice(0, n.bottles)
}

/** Trims names and tells twins apart, so the scoreboard is never ambiguous. */
export function guestNames(raw: string[]): string[] {
  const seen = new Map<string, number>()
  return raw
    .map((n) => n.trim().slice(0, NAME_MAX))
    .filter(Boolean)
    .slice(0, MAX_GUESTS)
    .map((n) => {
      const count = (seen.get(n.toLowerCase()) ?? 0) + 1
      seen.set(n.toLowerCase(), count)
      return count > 1 ? `${n} ${count}` : n
    })
}

export function startNight(theme: string, bottles: number, budget: number, guests: string[]): Night {
  const count = Math.min(bottles, getTheme(theme)!.items.length)
  return {
    theme,
    bottles: count,
    budget,
    guests,
    phase: "shop",
    guesses: Array.from({ length: count }, () => guests.map(() => null)),
    answers: Array.from({ length: count }, () => null),
  }
}

/** Whose turn it is: everyone guesses bag A, then bag B. Null when all have guessed. */
export function nextTurn(n: Night): { bag: number; guest: number } | null {
  for (let bag = 0; bag < n.bottles; bag++) {
    const guest = n.guesses[bag].indexOf(null)
    if (guest >= 0) return { bag, guest }
  }
  return null
}

export function withGuess(n: Night, bag: number, guest: number, guess: Guess): Night {
  const guesses = n.guesses.map((row, b) => (b === bag ? row.map((g, i) => (i === guest ? guess : g)) : row))
  const next = { ...n, guesses }
  return nextTurn(next) ? next : { ...next, phase: "reveal" }
}

/** Each bottle is in one bag, so choosing it again moves it. */
export function withAnswer(n: Night, bag: number, item: string): Night {
  return { ...n, answers: n.answers.map((a, b) => (b === bag ? item : a === item ? null : a)) }
}

export interface Standing {
  name: string
  right: number
  place: number
}

/** Most right answers first; people with the same score share a place. */
export function standings(n: Night): Standing[] {
  const scores = n.guests.map((name, g) => ({ name, right: n.answers.filter((a, b) => a != null && n.guesses[b][g]?.answer === a).length }))
  return scores
    .map((s) => ({ ...s, place: 1 + scores.filter((o) => o.right > s.right).length }))
    .sort((a, b) => a.place - b.place)
}

export interface BagResult {
  bag: string
  item: NightItem
  average: number
  guessedBy: string[]
}

/** What was in each bag, best liked first. */
export function bagResults(n: Night): BagResult[] {
  const items = nightItems(n)
  return n.answers
    .flatMap((answer, b) => {
      const item = items.find((i) => i.id === answer)
      if (!item) return []
      const ratings = n.guesses[b].flatMap((g) => (g ? [g.rating] : []))
      return [
        {
          bag: BAGS[b],
          item,
          average: ratings.length ? ratings.reduce((x, y) => x + y, 0) / ratings.length : 0,
          guessedBy: n.guests.filter((_, g) => n.guesses[b][g]?.answer === answer),
        },
      ]
    })
    .sort((a, b) => b.average - a.average)
}

export function shareNight(n: Night, url: string): string {
  const winners = standings(n).filter((s) => s.place === 1)
  const [favorite] = bagResults(n)
  return [
    `Tasting Night: ${getTheme(n.theme)!.name}`,
    winners[0].right > 0 ? `Best palate: ${winners.map((w) => w.name).join(" and ")}, ${winners[0].right} of ${n.bottles}` : "Nobody got one right",
    `Crowd favorite: ${favorite.item.label}, ${favorite.average.toFixed(1)} of 5`,
    url,
  ].join("\n")
}

/** A night that arrives damaged is dropped, since half of one can't be played. */
export function cleanNight(raw: unknown): Night | null {
  const [n] = list([raw])
  const theme = getTheme(text(n?.theme, 20))
  if (!n || !theme || !PHASES.includes(n.phase as NightPhase)) return null
  const bottles = n.bottles as number
  if (!Number.isInteger(bottles) || bottles < MIN_BOTTLES || bottles > theme.items.length) return null
  const guests = Array.isArray(n.guests) ? guestNames(n.guests.map((g) => text(g, NAME_MAX + 2))) : []
  if (guests.length < MIN_GUESTS) return null

  const ids = theme.items.slice(0, bottles).map((i) => i.id)
  const night: Night = {
    ...startNight(theme.id, bottles, BUDGETS.find((b) => b === n.budget) ?? BUDGETS[1], guests),
    phase: n.phase as NightPhase,
  }
  const rows = Array.isArray(n.guesses) ? n.guesses : []
  night.guesses = night.guesses.map((row, b) =>
    row.map((_, g) => {
      const [guess] = list([Array.isArray(rows[b]) ? rows[b][g] : null])
      const rating = scale(guess?.rating)
      return guess && rating && ids.includes(guess.answer as string) ? { answer: guess.answer as string, rating } : null
    }),
  )
  const answers = Array.isArray(n.answers) ? n.answers : []
  night.answers = night.answers.map((_, b) => (ids.includes(answers[b]) && answers.indexOf(answers[b]) === b ? answers[b] : null))

  if (night.phase !== "shop" && nextTurn(night)) night.phase = "taste"
  if (night.phase === "results" && night.answers.includes(null)) night.phase = "reveal"
  return night
}
