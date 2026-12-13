import Link from "next/link"
import { Nav } from "@/components/nav"
import { ContinueLearning } from "@/components/learn/continue-learning"
import { TrackProgressBar } from "@/components/learn/track-progress"
import { TRACKS, lessonsFor, trackHref, trackStampIds } from "@/content/learn"
import { GLOSSARY } from "@/lib/daily"

export const metadata = {
  title: "Wine Academy | Pour Decisions",
  description: "Free, bite-sized wine lessons: tasting, grapes, regions, winemaking and 8,000 years of wine history.",
}

function lessonCount(id: (typeof TRACKS)[number]["id"]): string {
  if (id === "winemaking") return "story and simulator"
  if (id === "history") return "interactive timeline"
  return `${lessonsFor(id).length} lessons`
}

export default function LearnPage() {
  return (
    <div className="min-h-screen">
      <Nav />
      <main className="container mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <h1 className="text-4xl text-ink">The course</h1>
        <p className="mb-6 mt-3 max-w-2xl text-lg leading-8 text-ink/75">
          Five tracks of short lessons, each with a quick check at the end. Start at the top, or go straight to what you want to know.
        </p>
        <ContinueLearning />

        <ul className="mt-10 divide-y divide-ink/10 border-y border-ink/10">
          {TRACKS.map((t) => (
            <li key={t.id}>
              <Link href={trackHref(t.id)} className="group grid items-center gap-x-8 gap-y-3 py-6 sm:grid-cols-[1fr_12rem]">
                <span>
                  <span className="block font-display text-2xl text-ink group-hover:text-rose-700">{t.title}</span>
                  <span className="mt-1 block text-ink/70">
                    {t.tagline} <span className="whitespace-nowrap text-ink/60">({lessonCount(t.id)})</span>
                  </span>
                </span>
                <TrackProgressBar stampIds={trackStampIds(t.id)} />
              </Link>
            </li>
          ))}
          <li>
            <Link href="/learn/glossary" className="group block py-6">
              <span className="block font-display text-2xl text-ink group-hover:text-rose-700">Glossary</span>
              <span className="mt-1 block text-ink/70">{GLOSSARY.length} essential wine words, with how to say them.</span>
            </Link>
          </li>
        </ul>
      </main>
    </div>
  )
}
