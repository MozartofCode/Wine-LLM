import glossary from "@/content/daily/glossary.json"
import { GRAPES } from "@/content/learn/grapes"
import { termAnchor } from "@/lib/learn/anchor"
import { grapeName } from "@/lib/study/notes"
import { grapeOf } from "@/lib/taste-profile"
import type { Wine } from "@/lib/types"

export interface LessonLink {
  name: string
  href: string
}

const MAX_LINKS = 3
const literal = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
const mentions = (text: string, word: string) => new RegExp(`(^|[^\\p{L}])${literal(word)}s?($|[^\\p{L}])`, "iu").test(text)

/** Lessons that explain an answer: words and grapes in the question first, then the grapes suggested. */
export function lessonsBehind(question: string, wines: Pick<Wine, "variety">[]): LessonLink[] {
  const asked = GRAPES.filter((g) => g.name.split(" / ").some((n) => mentions(question, n)))
  const suggested = wines.flatMap((w) => grapeOf(w.variety) ?? [])
  const links = [
    ...glossary.filter((t) => mentions(question, t.term)).map((t) => ({ name: t.term, href: `/learn/glossary#${termAnchor(t.term)}` })),
    ...[...asked, ...suggested].map((g) => ({ name: grapeName(g), href: `/learn/grapes/${g.slug}` })),
  ]
  return links.filter((l, i) => links.findIndex((o) => o.href === l.href) === i).slice(0, MAX_LINKS)
}
