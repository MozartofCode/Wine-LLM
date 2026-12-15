import Link from "next/link"
import { Nav } from "@/components/nav"
import { JsonLd } from "@/components/json-ld"
import { GlossaryList } from "@/components/learn/glossary-list"
import { GLOSSARY } from "@/lib/daily"
import { TERM_PAGES } from "@/lib/learn/library"
import { absolute, breadcrumbs, pageMeta } from "@/lib/site"
import { termAnchor } from "@/lib/learn/anchor"

export const metadata = pageMeta({
  title: "Wine Glossary | Wine Academy",
  description: "Plain-English definitions and pronunciations for the wine words you'll actually run into.",
  path: "/learn/glossary",
})

const pages = Object.fromEntries(TERM_PAGES.map((t) => [t.term, `/learn/glossary/${t.slug}`]))

export default function GlossaryPage() {
  return (
    <div className="min-h-screen">
      <JsonLd
        graph={[
          {
            "@type": "DefinedTermSet",
            name: "Wine glossary",
            url: absolute("/learn/glossary"),
            hasDefinedTerm: GLOSSARY.map((g) => ({
              "@type": "DefinedTerm",
              name: g.term,
              description: g.def,
              url: absolute(pages[g.term] ?? `/learn/glossary#${encodeURIComponent(termAnchor(g.term))}`),
            })),
          },
          breadcrumbs([["The course", "/learn"], ["Glossary", "/learn/glossary"]]),
        ]}
      />
      <Nav />
      <main className="container mx-auto max-w-3xl px-4 py-10">
        <Link href="/learn" className="text-sm font-medium text-rose-600 hover:text-rose-800">
          ← The course
        </Link>
        <h1 className="mt-2 text-4xl text-ink">Glossary</h1>
        <p className="mt-1 text-ink/70">Wine words, explained in plain English, with how to say them.</p>
        <div className="mt-6">
          <GlossaryList pages={pages} />
        </div>
      </main>
    </div>
  )
}
