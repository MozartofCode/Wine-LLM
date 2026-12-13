import { notFound } from "next/navigation"
import { JsonLd } from "@/components/json-ld"
import { LessonActions } from "@/components/learn/lesson-actions"
import { Breadcrumb, GrapeList, LinkRows, Passages } from "@/components/learn/reference"
import { Nav } from "@/components/nav"
import { TERM_PAGES, getTermPage } from "@/lib/learn/library"
import { absolute, breadcrumbs, describe, pageMeta } from "@/lib/site"

export const dynamicParams = false
export const generateStaticParams = () => TERM_PAGES.map((t) => ({ term: t.slug }))

type Props = { params: Promise<{ term: string }> }

export async function generateMetadata({ params }: Props) {
  const t = getTermPage((await params).term)
  if (!t) return {}
  return pageMeta({
    title: `${t.term} in wine: meaning and how to say it | Wine Academy`,
    description: describe(t.def, t.example, `Say it "${t.say}".`),
    path: `/learn/glossary/${t.slug}`,
  })
}

export default async function TermPage({ params }: Props) {
  const t = getTermPage((await params).term)
  if (!t) notFound()
  const path = `/learn/glossary/${t.slug}`

  return (
    <div className="min-h-screen">
      <JsonLd
        graph={[
          {
            "@type": "DefinedTerm",
            name: t.term,
            description: t.def,
            url: absolute(path),
            inDefinedTermSet: { "@type": "DefinedTermSet", name: "Wine glossary", url: absolute("/learn/glossary") },
          },
          breadcrumbs([["The course", "/learn"], ["Glossary", "/learn/glossary"], [t.term, path]]),
        ]}
      />
      <Nav />
      <main className="container mx-auto max-w-3xl px-4 py-10">
        <Breadcrumb items={[["The course", "/learn"], ["Glossary", "/learn/glossary"]]} />
        <h1 className="mt-3 text-4xl text-ink">{t.term}</h1>
        <p className="mt-1 text-ink/70">Say it: {t.say}</p>
        <p className="mt-5 max-w-prose text-xl leading-8 text-ink">{t.def}</p>
        <p className="mt-3 max-w-prose italic leading-7 text-ink/70">“{t.example}”</p>

        <div className="mt-12 space-y-12">
          <Passages title="What the course says about it" passages={t.passages} />
          <GrapeList title="Grapes where it comes up" grapes={t.grapes} />
          <LessonActions ask={`What does "${t.term}" mean in wine, and which bottle would show me?`} />
          <LinkRows
            rows={[
              {
                label: "More words",
                links: [
                  ...TERM_PAGES.filter((o) => o !== t).map((o) => ({ name: o.term, href: `/learn/glossary/${o.slug}` })),
                  { name: "Full glossary", href: "/learn/glossary" },
                ],
              },
            ]}
          />
        </div>
      </main>
    </div>
  )
}
