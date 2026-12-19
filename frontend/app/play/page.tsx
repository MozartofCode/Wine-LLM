import Link from "next/link"
import { ArrowUpDown, CalendarDays, MapPin, Quote, Shapes, Wine } from "lucide-react"
import { BlindGuess } from "@/components/blind-guess"
import { Nav } from "@/components/nav"
import { NightCard } from "@/components/play/night-card"
import { PracticeOverview } from "@/components/study/practice-overview"
import { fetchBlindPuzzle } from "@/lib/daily-api"

export const revalidate = 900

export const metadata = {
  title: "Wine games and practice",
  description: "A daily grape puzzle, quick wine games, review cards that come back before you forget, and a blind tasting to play with friends.",
}

const GAMES = [
  { href: "/play/grape-match", name: "Grape Match", about: "Match notes to grapes", icon: Shapes, tint: "bg-rose-100 text-rose-800" },
  { href: "/play/map-drop", name: "Map Drop", about: "Find ten regions", icon: MapPin, tint: "bg-bottle-100 text-bottle-800" },
  { href: "/play/higher-lower", name: "Higher or Lower", about: "Which costs more?", icon: ArrowUpDown, tint: "bg-amber-100 text-amber-800" },
  { href: "/practice/notes", name: "Name the grape", about: "From a critic's note", icon: Quote, tint: "bg-rose-100 text-rose-800" },
  { href: "/today", name: "Today in wine", about: "A three-minute read", icon: CalendarDays, tint: "bg-bottle-100 text-bottle-800" },
  { href: "/taste", name: "Tasting guide", about: "With a glass in hand", icon: Wine, tint: "bg-amber-100 text-amber-800" },
]

export default async function PlayPage() {
  const puzzle = await fetchBlindPuzzle()
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <h1 className="mb-6 text-4xl text-ink">Games and practice</h1>

        <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
          <div className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-8">
            {puzzle ? (
              <BlindGuess puzzle={puzzle} compact />
            ) : (
              <>
                <h2 className="text-2xl text-ink">Today&apos;s puzzle isn&apos;t ready</h2>
                <p className="mt-2 text-ink/70">Try again in a few minutes. The games below work in the meantime.</p>
              </>
            )}
          </div>
          <section aria-labelledby="games-title">
            <h2 id="games-title" className="sr-only">
              Games
            </h2>
            <ul className="grid grid-cols-2 gap-3">
              {GAMES.map((g) => (
                <li key={g.href}>
                  <Link href={g.href} className="group flex h-full flex-col gap-3 rounded-2xl border border-ink/10 bg-white p-4 hover:border-ink/40">
                    <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${g.tint}`}>
                      <g.icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span>
                      <span className="block font-semibold leading-snug text-ink group-hover:underline">{g.name}</span>
                      <span className="text-sm text-ink/65">{g.about}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="mt-5">
          <NightCard />
        </div>

        <h2 className="mb-5 mt-12 text-3xl text-ink">Review cards</h2>
        <PracticeOverview />
      </main>
    </>
  )
}
