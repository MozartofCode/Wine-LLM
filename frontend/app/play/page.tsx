import Link from "next/link"
import { BlindGuess } from "@/components/blind-guess"
import { Nav } from "@/components/nav"
import { LevelCard } from "@/components/play/level-card"
import { NightCard } from "@/components/play/night-card"
import { PracticeOverview } from "@/components/study/practice-overview"
import { fetchBlindPuzzle } from "@/lib/daily-api"
import { textLink } from "@/lib/button-styles"

export const revalidate = 900

export const metadata = {
  title: "Wine games and practice | Pour Decisions",
  description: "A daily blind guess, quick wine games, review cards that come back before you forget, and a blind tasting to play with friends.",
}

const GAMES = [
  { href: "/play/grape-match", name: "Grape Match", about: "Four notes, four grapes. Match them up." },
  { href: "/play/map-drop", name: "Map Drop", about: "Find ten wine regions on the world map." },
  { href: "/play/higher-lower", name: "Higher or Lower", about: "Guess which bottle costs more." },
  { href: "/practice/notes", name: "Read a tasting note", about: "A critic's note with the grape hidden. Judge it, then name it." },
]

export default async function PlayPage() {
  const puzzle = await fetchBlindPuzzle()
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <h1 className="mb-6 text-4xl text-ink">Play</h1>
        <LevelCard />

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
          <div className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-8">
            {puzzle ? (
              <BlindGuess puzzle={puzzle} compact />
            ) : (
              <>
                <h2 className="text-2xl text-ink">Today&apos;s blind guess isn&apos;t ready</h2>
                <p className="mt-2 text-ink/70">Try again in a few minutes. The games below work in the meantime.</p>
              </>
            )}
          </div>
          <section>
            <h2 className="text-2xl text-ink">Games</h2>
            <ul className="mt-3 border-t border-ink/10">
              {GAMES.map((g) => (
                <li key={g.href} className="border-b border-ink/10">
                  <Link href={g.href} className="group block py-3.5">
                    <span className="font-semibold text-ink group-hover:text-rose-700 group-hover:underline">{g.name}</span>
                    <span className="block text-ink/70">{g.about}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-ink/70">
              Only have three minutes? Read{" "}
              <Link href="/today" className={textLink}>
                today in wine
              </Link>
              .
            </p>
          </section>
        </div>

        <div className="mt-5">
          <NightCard />
        </div>

        <h2 className="mb-5 mt-14 text-3xl text-ink">Review cards</h2>
        <PracticeOverview />
      </main>
    </>
  )
}
