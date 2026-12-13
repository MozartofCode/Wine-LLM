// Every study card is built from content that already exists in /content:
// glossary terms, grape lessons, the region list and the lesson questions.
import glossary from "@/content/daily/glossary.json"
import regions from "@/content/play/regions.json"
import { LESSONS, getTrack, lessonStamp } from "@/content/learn"
import { GRAPES } from "@/content/learn/grapes"
import { HISTORY_QUIZ } from "@/content/learn/history"
import { MAKING_QUIZ } from "@/content/learn/winemaking"
import type { QuizQuestion } from "@/content/learn/types"
import { hash } from "@/lib/shuffle"

export type DeckId = "words" | "grapes" | "regions" | "lessons"

export interface StudyCard {
  id: string
  deck: DeckId
  /** What the card tests, used to find weak areas. */
  topic: string
  prompt: string
  /** Lesson or page that teaches this. */
  href: string
  /** Multiple choice when set; otherwise recall the answer and grade yourself. */
  question?: QuizQuestion
  answer: string
  detail?: string
  /** Stamp of the lesson the card belongs to, so finished lessons come first. */
  stampId?: string
}

export const DECKS: { id: DeckId; title: string; about: string }[] = [
  { id: "words", title: "Wine words", about: "Say what each term means before you turn the card." },
  { id: "grapes", title: "Grapes", about: "Name the grape from its aromas, and place it on the map." },
  { id: "regions", title: "Regions", about: "Which country, and what is it known for?" },
  { id: "lessons", title: "Lesson questions", about: "Every question from the lessons, brought back over time." },
]

export function termAnchor(term: string): string {
  return term.toLowerCase().replace(/\s+/g, "-")
}

/** Stable id: survives reordering, changes only if the question is rewritten. */
export function questionCardId(stampId: string, q: string): string {
  return `${stampId.replace(/^lesson:/, "q:")}:${hash(q).toString(36)}`
}

const shortName = (name: string) => name.split(" /")[0]

const wordCards: StudyCard[] = glossary.map((g) => ({
  id: `word:${termAnchor(g.term)}`,
  deck: "words",
  topic: "Wine words",
  prompt: g.term,
  answer: g.def,
  detail: g.example,
  href: `/learn/glossary#${termAnchor(g.term)}`,
}))

const grapeCards: StudyCard[] = GRAPES.flatMap((g) => {
  const common = { deck: "grapes" as const, topic: shortName(g.name), href: `/learn/grapes/${g.slug}`, stampId: lessonStamp("grapes", g.slug) }
  return [
    {
      ...common,
      id: `grape:${g.slug}:aromas`,
      prompt: `Which ${g.color} grape often smells of ${g.aromas.slice(0, 4).join(", ")}?`,
      answer: g.name,
      detail: g.intro,
    },
    {
      ...common,
      id: `grape:${g.slug}:places`,
      prompt: `Where does ${shortName(g.name)} do well? Name two places.`,
      answer: g.places,
    },
  ]
})

const regionCards: StudyCard[] = regions.map((r) => ({
  id: `region:${termAnchor(r.region)}`,
  deck: "regions",
  topic: "World regions",
  prompt: `${r.region}: which country, and what is it known for?`,
  answer: r.country,
  detail: r.fact,
  href: `/learn/places#${termAnchor(r.region)}`,
}))

function questionCards(questions: QuizQuestion[], stampId: string, topic: string, href: string): StudyCard[] {
  return questions.map((question) => ({
    id: questionCardId(stampId, question.q),
    deck: "lessons",
    topic,
    prompt: question.q,
    question,
    answer: question.options[question.answer],
    detail: question.why,
    href,
    stampId,
  }))
}

const lessonCards: StudyCard[] = [
  ...LESSONS.flatMap((l) =>
    questionCards(l.quiz, lessonStamp(l.track, l.slug), l.track === "grapes" ? shortName(l.title) : l.title, `/learn/${l.track}/${l.slug}`),
  ),
  ...questionCards(MAKING_QUIZ, lessonStamp("winemaking", "vine-to-bottle"), getTrack("winemaking")!.title, "/learn/winemaking"),
  ...questionCards(HISTORY_QUIZ, lessonStamp("history", "timeline"), getTrack("history")!.title, "/learn/history"),
]

export const CARDS: StudyCard[] = [...wordCards, ...grapeCards, ...regionCards, ...lessonCards]
const byId = new Map(CARDS.map((c) => [c.id, c]))
export const getCard = (id: string) => byId.get(id)
