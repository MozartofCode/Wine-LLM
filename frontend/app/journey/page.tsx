import Link from "next/link"
import { Journey } from "@/components/flight/journey"
import { Nav } from "@/components/nav"
import { textLink } from "@/lib/button-styles"

export const metadata = {
  title: "Your journey",
  description: "Every wine lesson as one road: a lesson, five review cards and a quick game each day, from a first glass to how wine is made.",
}

const MORE = [
  ["/play", "All games"],
  ["/learn/glossary", "Glossary"],
  ["/learn/places", "Places"],
]

export default function JourneyPage() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-md px-4 pb-10 pt-7 sm:pt-10">
        <h1 className="mb-5 text-center text-3xl text-ink">Your journey</h1>
        <Journey />
        <ul className="mt-8 flex justify-center gap-6">
          {MORE.map(([href, name]) => (
            <li key={href}>
              <Link href={href} className={textLink}>
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}
