import Link from "next/link"
import { notFound } from "next/navigation"
import { JsonLd } from "@/components/json-ld"
import { LessonActions } from "@/components/learn/lesson-actions"
import { Breadcrumb, GrapeList, LinkRows, Passages } from "@/components/learn/reference"
import { Nav } from "@/components/nav"
import { PLACE_PAGES, getPlacePage, lessonHref, shortName, type PlacePage } from "@/lib/learn/library"
import { absolute, breadcrumbs, describe, pageMeta } from "@/lib/site"

export const dynamicParams = false
export const generateStaticParams = () => PLACE_PAGES.map((p) => ({ place: p.slug }))

type Props = { params: Promise<{ place: string }> }

const grapeNames = (p: PlacePage) => p.grapes.map((g) => shortName(g.name)).join(", ")

export async function generateMetadata({ params }: Props) {
  const p = getPlacePage((await params).place)
  if (!p) return {}
  return pageMeta({
    title: `${p.name} wine: grapes, taste and food | Wine Academy`,
    description: describe(`${p.name}, ${p.country}.`, p.fact, `Main grapes in our lessons: ${grapeNames(p)}.`),
    path: `/learn/places/${p.slug}`,
  })
}

export default async function Place({ params }: Props) {
  const p = getPlacePage((await params).place)
  if (!p) notFound()
  const path = `/learn/places/${p.slug}`
  const neighbors = PLACE_PAGES.filter((o) => o !== p)

  return (
    <div className="min-h-screen">
      <JsonLd
        graph={[
          {
            "@type": "WebPage",
            name: `${p.name} wine`,
            description: p.fact,
            url: absolute(path),
            inLanguage: "en",
            isAccessibleForFree: true,
            about: { "@type": "Place", name: p.name, containedInPlace: { "@type": "Country", name: p.country } },
          },
          breadcrumbs([["The course", "/learn"], ["Places", "/learn/places"], [p.name, path]]),
        ]}
      />
      <Nav />
      <main className="container mx-auto max-w-3xl px-4 py-10">
        <Breadcrumb items={[["The course", "/learn"], ["Places", "/learn/places"]]} />
        <h1 className="mt-3 text-4xl text-ink">{p.name}</h1>
        <p className="mt-1 text-ink/70">{p.country}</p>
        <p className="mt-5 max-w-prose text-xl leading-8 text-ink">{p.fact}</p>
        <Link
          // The country leaves out wines that only borrow the name, like "Bordeaux-style" reds.
          href={`/explore?${new URLSearchParams({ q: p.name, country: p.country })}`}
          className="mt-6 inline-block rounded-full bg-rose-700 px-5 py-2.5 font-semibold text-white hover:bg-rose-800"
        >
          See {p.name} wines
        </Link>

        <div className="mt-12 space-y-12">
          <GrapeList title={p.grapes.length === 1 ? "The grape to know" : "Grapes to know"} grapes={p.grapes} />
          <Passages title="What the course says about it" passages={p.passages} />
          <LessonActions ask={`I want to try a wine from ${p.name}. What should I expect, and which bottle is good value?`} />
          <LinkRows
            rows={[
              { label: "The country", links: p.lesson ? [{ name: p.lesson.title, href: lessonHref(p.lesson) }] : [] },
              {
                label: "More places",
                links: [...neighbors.map((o) => ({ name: o.name, href: `/learn/places/${o.slug}` })), { name: "All places", href: "/learn/places" }],
              },
            ]}
          />
        </div>
      </main>
    </div>
  )
}
