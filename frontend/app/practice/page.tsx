import Link from "next/link"
import { Nav } from "@/components/nav"
import { PracticeOverview } from "@/components/study/practice-overview"

export const metadata = {
  title: "Practice wine | Pour Decisions",
  description: "Spaced-repetition cards, tasting-note practice and quick wine games. Your progress stays in your browser.",
}

const EXERCISES = [
  { href: "/practice/notes", name: "Read a tasting note", about: "A critic's real note with the grape hidden. Judge the structure, then name the grape." },
  { href: "/play/blind", name: "Daily blind guess", about: "One note and five guesses. Everyone gets the same one each day." },
  { href: "/play/grape-match", name: "Grape Match", about: "Four notes, four grapes. Match them up." },
  { href: "/play/map-drop", name: "Map Drop", about: "Find ten wine regions on the world map." },
  { href: "/today", name: "Today in wine", about: "A word, a short read and a slice of history." },
  { href: "/play/higher-lower", name: "Higher or Lower", about: "Guess which bottle costs more. Mostly for fun." },
]

export default function PracticePage() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <h1 className="mb-8 text-4xl text-ink">Practice</h1>
        <PracticeOverview />
        <section className="mt-14">
          <h2 className="text-2xl text-ink">Exercises and games</h2>
          <ul className="mt-4 grid gap-x-10 border-t border-ink/10 sm:grid-cols-2">
            {EXERCISES.map((e) => (
              <li key={e.href} className="border-b border-ink/10">
                <Link href={e.href} className="group block py-4">
                  <span className="font-semibold text-ink group-hover:text-rose-700 group-hover:underline">{e.name}</span>
                  <span className="block leading-7 text-ink/70">{e.about}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  )
}
