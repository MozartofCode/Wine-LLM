import Link from "next/link"
import { LearningPath } from "@/components/learn/learning-path"
import { Nav } from "@/components/nav"
import { TRACKS, trackHref } from "@/content/learn"
import { GLOSSARY } from "@/lib/daily"

export const metadata = {
  title: "Learn wine",
  description: "Free, bite-sized wine lessons on one path: tasting, buying, grapes, regions, winemaking and 8,000 years of history.",
}

export default function LearnPage() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <h1 className="text-4xl text-ink sm:text-5xl">Learn</h1>
        <p className="mt-3 max-w-2xl text-lg leading-8 text-ink/75">One path, a few minutes at a time. Skip ahead whenever you like.</p>
        <ul className="mb-10 mt-5 flex gap-2 overflow-x-auto pb-1" aria-label="Look something up">
          {[...TRACKS.map((t) => [trackHref(t.id), t.title]), ["/learn/places", "Places"], ["/learn/glossary", `${GLOSSARY.length} wine words`]].map(([href, name]) => (
            <li key={href} className="shrink-0">
              <Link href={href} className="block rounded-full border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink/80 hover:border-ink/40 hover:text-ink">
                {name}
              </Link>
            </li>
          ))}
        </ul>
        <LearningPath />
      </main>
    </>
  )
}
