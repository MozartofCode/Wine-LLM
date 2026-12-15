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
  title: "Wine regions to know, by country | Wine Academy",
  description: `${regions.length} wine regions in ${countries.length} countries, and what each one is known for.`,
  path: "/learn/places",
})

export default function PlacesPage() {
  const pages = new Map(PLACE_PAGES.map((p) => [p.name, `/learn/places/${p.slug}`]))
  return (
    <div className="min-h-screen">
      <JsonLd graph={[breadcrumbs([["The course", "/learn"], ["Places", "/learn/places"]])]} />
      <Nav />
      <main className="container mx-auto max-w-3xl px-4 py-10">
        <Breadcrumb items={[["The course", "/learn"], ["Regions", "/learn/regions"]]} />
        <h1 className="mt-3 text-4xl text-ink">Places to know</h1>
        <p className="mt-2 max-w-prose text-ink/70">
          {regions.length} wine regions in {countries.length} countries, and what each one is known for. You can also{" "}
          <Link href="/play/map-drop" className="font-medium text-rose-700 underline underline-offset-4 hover:text-rose-900">
            find them on a map
          </Link>
          .
        </p>
        <div className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
          {countries.map((country) => {
            const lesson = COUNTRY_TO_REGION_SLUG[country]
            return (
              <section key={country} className="gap-6 py-6 sm:grid sm:grid-cols-[10rem_1fr]">
                <h2 className="text-xl text-ink">
                  {lesson ? (
                    <Link href={`/learn/regions/${lesson}`} className="hover:text-rose-700">
                      {country}
                    </Link>
                  ) : (
                    country
                  )}
                </h2>
                <ul className="mt-3 space-y-4 sm:mt-0">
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
                          <p className="mt-1 leading-7 text-gray-700">{r.fact}</p>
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
