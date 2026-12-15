import Link from "next/link"
import { LearningPath } from "@/components/learn/learning-path"
import { Nav } from "@/components/nav"
import { TRACKS, trackHref } from "@/content/learn"
import { textLink } from "@/lib/button-styles"
import { GLOSSARY } from "@/lib/daily"

export const metadata = {
  title: "Learn wine | Pour Decisions",
  description: "Free, bite-sized wine lessons on one path: tasting, buying, grapes, regions, winemaking and 8,000 years of history.",
}

export default function LearnPage() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <h1 className="text-4xl text-ink sm:text-5xl">Learn</h1>
        <p className="mt-3 max-w-2xl text-lg leading-8 text-ink/75">
          One path from your first glass to what happens in the cellar. Lessons take a few minutes and end with a quick check. Skip ahead whenever
          you like.
        </p>
        <p className="mb-12 mt-4 flex flex-wrap gap-x-5 gap-y-2">
          <span className="text-ink/70">Looking something up?</span>
          {TRACKS.map((t) => (
            <Link key={t.id} href={trackHref(t.id)} className={textLink}>
              {t.title}
            </Link>
          ))}
          <Link href="/learn/places" className={textLink}>
            Places
          </Link>
          <Link href="/learn/glossary" className={textLink}>
            {GLOSSARY.length} wine words
          </Link>
        </p>
        <LearningPath />
      </main>
    </>
  )
}
