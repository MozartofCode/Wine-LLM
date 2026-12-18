import Link from "next/link"
import { BookOpen, Compass, Dices, MessageCircle, Users, Wine } from "lucide-react"
import { FlightCard } from "@/components/flight/flight-card"
import { Journey } from "@/components/home/journey"
import { Nav } from "@/components/nav"
import { GLOSSARY } from "@/lib/daily"
import { textLink } from "@/lib/button-styles"

const MORE = [
  { href: "/chat", name: "Ask the wine guide", about: "A bottle for tonight", icon: MessageCircle, tint: "bg-rose-100 text-rose-800" },
  { href: "/explore", name: "Explore wines", about: "Search real reviews", icon: Compass, tint: "bg-bottle-100 text-bottle-800" },
  { href: "/play", name: "Games", about: "Six quick ones", icon: Dices, tint: "bg-amber-100 text-amber-800" },
  { href: "/taste", name: "Tasting guide", about: "With a glass in hand", icon: Wine, tint: "bg-rose-100 text-rose-800" },
  { href: "/night", name: "Tasting Night", about: "Play it with friends", icon: Users, tint: "bg-bottle-100 text-bottle-800" },
  { href: "/learn/glossary", name: "Glossary", about: `${GLOSSARY.length} wine words`, icon: BookOpen, tint: "bg-amber-100 text-amber-800" },
]

export default function Home() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-6xl px-4 pb-6 pt-7 lg:pt-12">
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          <div className="lg:sticky lg:top-24">
            <h1 className="text-[2.1rem] leading-[1.1] text-ink sm:text-[2.6rem]">Learn wine, a few minutes a day</h1>
            <p className="mb-6 mt-3 text-lg leading-8 text-ink/75">One short lesson, five cards and a quick game. Free.</p>
            <FlightCard />
          </div>

          <section aria-labelledby="path-title">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 id="path-title" className="text-2xl text-ink sm:text-3xl">
                Your path
              </h2>
              <Link href="/learn" className={textLink}>
                All lessons as a list
              </Link>
            </div>
            <Journey />
          </section>
        </div>

        <section aria-labelledby="more-title" className="mt-14 border-t border-ink/10 pt-9">
          <h2 id="more-title" className="text-2xl text-ink">
            When you want more
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            {MORE.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className="group flex h-full flex-col gap-3 rounded-2xl border border-ink/10 bg-white p-4 hover:border-ink/40">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${m.tint}`}>
                    <m.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block font-semibold leading-snug text-ink group-hover:underline">{m.name}</span>
                    <span className="text-sm text-ink/65">{m.about}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  )
}
