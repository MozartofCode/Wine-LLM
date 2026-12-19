import Link from "next/link"
import { JsonLd } from "@/components/json-ld"
import { Breadcrumb } from "@/components/learn/reference"
import { Nav } from "@/components/nav"
import { COUNTRY_TO_REGION_SLUG } from "@/content/learn"
import regions from "@/content/play/regions.json"
import { PLACE_PAGES } from "@/lib/learn/library"
import { breadcrumbs, pageMeta } from "@/lib/site"
import { termAnchor } from "@/lib/learn/anchor"

const countries = [...new Set(regions.map((r) => r.country))].sort()

export const metadata = pageMeta({
  title: "Wine regions to know, by country",
  description: `${regions.length} wine regions in ${countries.length} countries, and what each one is known for.`,
  path: "/learn/places",
})

export default function PlacesPage() {
  const pages = new Map(PLACE_PAGES.map((p) => [p.name, `/learn/places/${p.slug}`]))
  return (
    <div className="min-h-screen">
      <JsonLd graph={[breadcrumbs([["The course", "/journey"], ["Places", "/learn/places"]])]} />
      <Nav />
      <main className="container mx-auto max-w-4xl px-4 py-8 sm:py-10">
        <Breadcrumb items={[["The course", "/journey"], ["Regions", "/learn/regions"]]} />
        <h1 className="mt-3 text-4xl text-ink">Places to know</h1>
        <p className="mt-2 max-w-prose text-ink/70">
          {regions.length} regions in {countries.length} countries. You can also{" "}
          <Link href="/play/map-drop" className="font-medium text-rose-700 underline underline-offset-4 hover:text-rose-900">
            find them on a map
          </Link>
          .
        </p>
        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          {countries.map((country) => {
            const lesson = COUNTRY_TO_REGION_SLUG[country]
            return (
              <section key={country} className="rounded-2xl border border-ink/10 bg-white p-5">
                <h2 className="text-xl text-ink">
                  {lesson ? (
                    <Link href={`/learn/regions/${lesson}`} className="hover:text-rose-700 hover:underline">
                      {country}
                    </Link>
                  ) : (
                    country
                  )}
                </h2>
                <ul className="mt-3 space-y-3">
                  {regions
                    .filter((r) => r.country === country)
                    .map((r) => {
                      const href = pages.get(r.region)
                      return (
                        <li key={r.region} id={termAnchor(r.region)} className="scroll-mt-24">
                          {href ? (
                            <Link href={href} className="font-semibold text-rose-700 underline decoration-rose-300 underline-offset-4 hover:text-rose-900">
                              {r.region}
                            </Link>
                          ) : (
                            <span className="font-semibold text-ink">{r.region}</span>
                          )}
                          <p className="mt-0.5 text-sm leading-6 text-ink/70">{r.fact}</p>
                        </li>
                      )
                    })}
                </ul>
              </section>
            )
          })}
        </div>
      </main>
    </div>
  )
}
