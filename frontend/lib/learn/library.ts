// Place and glossary pages are put together from what the course already says.
// Nothing here adds wine facts: it finds the passages that mention a name, so
// every sentence on those pages can be traced back to a lesson.
import { ERAS } from "@/content/learn/history"
import { GRAPES, type Grape } from "@/content/learn/grapes"
import { MAKING_STEPS } from "@/content/learn/winemaking"
import { COUNTRY_TO_REGION_SLUG, LESSONS, getLesson, type Lesson } from "@/content/learn"
import sips from "@/content/daily/sips.json"
import glossary from "@/content/daily/glossary.json"
import history from "@/content/daily/history.json"
import regions from "@/content/play/regions.json"

/** A page needs this much beyond its definition, or it stays an entry in a list. */
export const MIN_PASSAGES = 3
export const MIN_WORDS = 75

export interface Passage {
  text: string
  /** Where the course says it. */
  source: string
  /** Left out when the text has no permanent page, like a daily sip. */
  href?: string
}

export interface TermPage {
  slug: string
  term: string
  say: string
  def: string
  example: string
  passages: Passage[]
  grapes: Grape[]
}

export interface PlacePage {
  slug: string
  name: string
  country: string
  fact: string
  passages: Passage[]
  grapes: Grape[]
  lesson?: Lesson
}

export const slugify = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

export const shortName = (name: string) => name.split(" /")[0]
export const lessonHref = (l: Lesson) => `/learn/${l.track}/${l.slug}`

const datedHistory = Object.values(history.dated)
const datedYears = new Set(datedHistory.map((h) => h.year))
const eraYears = new Set(ERAS.map((e) => e.year))

const PASSAGES: Passage[] = [
  ...LESSONS.flatMap((l) => {
    const from = { source: l.title, href: lessonHref(l) }
    return l.sections.flatMap((s) => [
      ...s.body.map((text) => ({ text, ...from })),
      // A grape's own lists of aromas and places are shown as links, not quotes.
      ...(l.track === "grapes" ? [] : (s.points ?? []).map((p) => ({ text: `${p.label}: ${p.text}`, ...from }))),
      ...(s.tip ? [{ text: s.tip, ...from }] : []),
    ])
  }),
  ...MAKING_STEPS.map((m) => ({ text: m.body, source: `How wine is made: ${m.title.toLowerCase()}`, href: "/learn/winemaking" })),
  // Some events are told twice; the dated version has the names and details.
  ...ERAS.filter((e) => !datedYears.has(e.year)).map((e) => ({ text: e.story, source: `Wine history: ${e.title}`, href: "/learn/history" })),
  ...datedHistory.map((h) => ({ text: h.body, source: `Wine history: ${h.title}`, href: eraYears.has(h.year) ? "/learn/history" : undefined })),
  ...history.anytime.filter((h) => h.year >= 1970).map((h) => ({ text: h.body, source: `Wine history: ${h.title}` })),
  ...sips.map((s) => ({ text: s.body, source: `Daily sip: ${s.title}` })),
]

const words = (text: string) => text.toLowerCase().match(/[\p{L}\d]+/gu) ?? []

/** Two tellings of the same point: most of the shorter one's words are in the other. */
function saysTheSame(a: Passage, b: Passage): boolean {
  const [x, y] = [new Set(words(a.text)), new Set(words(b.text))]
  if (Math.min(x.size, y.size) < 10) return false // a short fact, not a retelling
  return [...x].filter((w) => y.has(w)).length / Math.min(x.size, y.size) > 0.6
}

const mentions = (pattern: string) => new RegExp(`(?<![\\p{L}-])(?:${pattern})(?![\\p{L}])`, "u")

function passagesAbout(pattern: string): Passage[] {
  const find = mentions(pattern)
  // "Daily sip: Terroir…" has a heading of its own; a plain lesson title does not count.
  const heading = (p: Passage) => p.source.replace(/^[^:]*(: |$)/, "")
  // Passages that open with the name are about it, so they go first.
  const rank = (p: Passage) => (p.text.search(find) === 0 ? 0 : find.test(heading(p)) || find.test(p.text.slice(0, 40)) ? 1 : 2)
  // "Barolo: Nebbiolo" makes sense in a table, not as a quote.
  return PASSAGES.filter((p) => words(p.text).length >= 5 && (find.test(p.text) || find.test(heading(p))))
    .sort((a, b) => rank(a) - rank(b))
    .reduce<Passage[]>((kept, p) => (kept.some((k) => saysTheSame(k, p)) ? kept : [...kept, p]), [])
}

const enough = (passages: Passage[]) =>
  passages.length >= MIN_PASSAGES && passages.reduce((n, p) => n + words(p.text).length, 0) >= MIN_WORDS

// The wording the lessons use for an idea, when it isn't the glossary's own word.
const TERM_PATTERNS: Record<string, string> = {
  Tannin: "[Tt]annins?|[Tt]annic",
  Terroir: "[Tt]erroir|climats|which plots",
  Corked: "corked|cork taint",
  // Not "vintage Port", which is a style of Port.
  Vintage: "[Vv]intage(?! Port)",
  Crianza: "Crianza|Reserva",
  Appellation: "appellations?|AOC|DOCG|AVA|controlled place names",
  "Off-dry": "[Oo]ff-dry|some sugar remains|dry just means",
  "Skin contact": "skin contact|skins stay|pinkish skins|color comes from the skins",
  "Méthode traditionnelle": "Champagne way|Champagne-method",
  Lees: "lees|[Ss]ur lie",
}

const PLACE_PATTERNS: Record<string, string> = {
  "Napa Valley": "Napa",
  "Willamette Valley": "Willamette|Oregon",
  "Barossa Valley": "Barossa",
  "Maipo Valley": "Maipo",
  Douro: "Douro|Port",
  Montalcino: "Montalcino|Brunello",
  "Ribera del Duero": "Ribera",
}

const literal = (name: string) => `${name}|${name.toLowerCase()}`

export const TERM_PAGES: TermPage[] = glossary
  .map((g) => {
    const pattern = TERM_PATTERNS[g.term] ?? literal(g.term)
    const passages = passagesAbout(pattern)
    const find = mentions(pattern)
    return { ...g, slug: slugify(g.term), passages, grapes: GRAPES.filter((x) => find.test(`${x.intro} ${x.story} ${x.funFact}`)) }
  })
  .filter((t) => enough(t.passages))

export const PLACE_PAGES: PlacePage[] = regions
  .map((r) => {
    const pattern = PLACE_PATTERNS[r.region] ?? r.region
    const find = mentions(pattern)
    const lessonSlug = COUNTRY_TO_REGION_SLUG[r.country]
    return {
      slug: slugify(r.region),
      name: r.region,
      country: r.country,
      fact: r.fact,
      passages: passagesAbout(pattern),
      grapes: GRAPES.filter((g) => find.test(g.places)),
      lesson: lessonSlug ? getLesson("regions", lessonSlug) : undefined,
    }
  })
  .filter((p) => enough(p.passages))

export const getTermPage = (slug: string) => TERM_PAGES.find((t) => t.slug === slug)
export const getPlacePage = (slug: string) => PLACE_PAGES.find((p) => p.slug === slug)

/** "Pinot Gris / Grigio" is written both ways in the lessons. "Cabernet" alone means Sauvignon, unless Franc follows. */
function grapePattern(g: Grape): string {
  if (g.slug === "cabernet-sauvignon") return "Cabernet(?! Franc)"
  const [first, second] = g.name.split(" / ")
  if (!second) return first
  return `${first}|${second === "Grigio" ? "Pinot Grigio" : second}`
}

/** What other lessons say about this lesson's grape. */
export function elsewhere(lesson: Lesson): Passage[] {
  const grape = lesson.track === "grapes" && GRAPES.find((g) => g.slug === lesson.slug)
  return grape ? passagesAbout(grapePattern(grape)).filter((p) => p.href !== lessonHref(lesson)) : []
}

/** Pages that go deeper on something this lesson mentions. */
export function relatedTo(lesson: Lesson): { grapes: Grape[]; places: PlacePage[]; terms: TermPage[] } {
  const href = lessonHref(lesson)
  const quotes = (page: { passages: Passage[] }) => page.passages.some((p) => p.href === href)
  const text = lesson.sections.flatMap((s) => [...s.body, ...(s.points ?? []).map((p) => p.text), s.tip ?? ""]).join(" ")
  return {
    grapes: lesson.track === "regions" ? GRAPES.filter((g) => mentions(grapePattern(g)).test(text)) : [],
    places: PLACE_PAGES.filter((p) => quotes(p) || p.grapes.some((g) => lesson.track === "grapes" && g.slug === lesson.slug) || p.lesson === lesson),
    terms: TERM_PAGES.filter(quotes),
  }
}
