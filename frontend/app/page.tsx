import Link from "next/link"
import { Journey } from "@/components/flight/journey"
import { Nav } from "@/components/nav"
import { textLink } from "@/lib/button-styles"

const MORE = [
  ["/play", "All games"],
  ["/learn/glossary", "Glossary"],
  ["/learn/places", "Places"],
]

export default function Home() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-md px-4 pb-10 pt-8 sm:pt-12">
        <h1 className="mb-6 text-center text-[2rem] leading-[1.1] text-ink sm:text-[2.4rem]">Learn wine, a few minutes a day</h1>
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
