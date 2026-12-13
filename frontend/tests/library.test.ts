import { describe, expect, it } from "vitest"
import sitemap from "@/app/sitemap"
import { generateMetadata as lessonMeta } from "@/app/learn/[track]/[slug]/page"
import { generateMetadata as placeMeta } from "@/app/learn/places/[place]/page"
import { generateMetadata as termMeta } from "@/app/learn/glossary/[term]/page"
import { LESSONS, getLesson } from "@/content/learn"
import { MIN_PASSAGES, PLACE_PAGES, TERM_PAGES, elsewhere, getPlacePage, getTermPage, relatedTo, slugify } from "@/lib/learn/library"
import { absolute, describe as joinSentences } from "@/lib/site"

describe("grape, place and glossary pages", () => {
  it("only gives a page to names the course says enough about", () => {
    for (const page of [...TERM_PAGES, ...PLACE_PAGES]) {
      expect(page.passages.length).toBeGreaterThanOrEqual(MIN_PASSAGES)
      expect(new Set(page.passages.map((p) => p.text)).size).toBe(page.passages.length)
    }
    expect(getTermPage("tannin")).toBeDefined()
    expect(getTermPage("punt")).toBeUndefined()
    expect(getPlacePage("barolo")?.grapes.map((g) => g.slug)).toEqual(["nebbiolo"])
    expect(getPlacePage("santorini")).toBeUndefined()
  })

  it("keeps names apart that only look alike", () => {
    const cabernet = elsewhere(getLesson("grapes", "cabernet-sauvignon")!)
    expect(cabernet.length).toBeGreaterThan(0)
    expect(cabernet.every((p) => /Cabernet(?! Franc)/.test(p.text))).toBe(true)
    expect(slugify("Méthode traditionnelle")).toBe("methode-traditionnelle")
  })

  it("links a lesson to the places and words it mentions", () => {
    const { places, terms } = relatedTo(getLesson("grapes", "nebbiolo")!)
    expect(places.map((p) => p.slug)).toContain("barolo")
    expect(terms.map((t) => t.slug)).toContain("tannin")
  })

  it("gives every page its own title and description", async () => {
    const metas = await Promise.all([
      ...LESSONS.map((l) => lessonMeta({ params: Promise.resolve({ track: l.track, slug: l.slug }) })),
      ...TERM_PAGES.map((t) => termMeta({ params: Promise.resolve({ term: t.slug }) })),
      ...PLACE_PAGES.map((p) => placeMeta({ params: Promise.resolve({ place: p.slug }) })),
    ])
    expect(new Set(metas.map((m) => m.title)).size).toBe(metas.length)
    expect(new Set(metas.map((m) => m.description)).size).toBe(metas.length)
    for (const m of metas) expect(m.description!.length, String(m.title)).toBeLessThanOrEqual(160)
  })

  it("lists every page once in the sitemap", () => {
    const urls = sitemap().map((s) => s.url)
    expect(new Set(urls).size).toBe(urls.length)
    for (const p of PLACE_PAGES) expect(urls).toContain(absolute(`/learn/places/${p.slug}`))
    for (const t of TERM_PAGES) expect(urls).toContain(absolute(`/learn/glossary/${t.slug}`))
  })

  it("never cuts a sentence to fit a description", () => {
    expect(joinSentences("One.", "Two.")).toBe("One. Two.")
    expect(joinSentences("One.", "x".repeat(200), "Two.")).toBe("One. Two.")
  })
})
