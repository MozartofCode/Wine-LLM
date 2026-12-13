import Link from "next/link"
import { AskForm } from "@/components/ask-form"
import { ContinueLearning } from "@/components/learn/continue-learning"
import { TastingMat } from "@/components/learn/tasting-mat"
import { TrackProgressBar } from "@/components/learn/track-progress"
import { Nav } from "@/components/nav"
import { TRACKS, trackHref, trackStampIds } from "@/content/learn"
import { CARDS } from "@/lib/study/cards"

const PROMPTS = ["What should I drink with mushroom risotto?", "A white under $20 that isn't Chardonnay", "What is tannin?"]

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <section className="container mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-20">
          <div>
            <h1 className="text-[2.6rem] leading-[1.08] text-ink sm:text-6xl">Learn wine properly, three minutes at a time</h1>
            <p className="mb-8 mt-5 max-w-lg text-lg leading-8 text-ink/75">
              Short lessons on tasting, grapes and regions. Then practice that brings back what you forget, right before you forget it.
            </p>
            <ContinueLearning />
          </div>
          <TastingMat />
        </section>

        <section className="border-y border-ink/10 bg-white">
          <div className="container mx-auto grid max-w-6xl gap-8 px-4 py-14 lg:grid-cols-[1fr_2fr]">
            <div>
              <h2 className="text-3xl text-ink">The course</h2>
              <p className="mt-2 max-w-xs leading-7 text-ink/70">Start anywhere. Each lesson ends with a three-question check.</p>
            </div>
            <ul className="divide-y divide-ink/10 border-y border-ink/10">
              {TRACKS.map((t) => (
                <li key={t.id}>
                  <Link href={trackHref(t.id)} className="group grid items-center gap-x-6 gap-y-2 py-5 sm:grid-cols-[1fr_11rem]">
                    <span>
                      <span className="block text-lg font-semibold text-ink group-hover:text-rose-700 group-hover:underline">{t.title}</span>
                      <span className="text-ink/70">{t.tagline}</span>
                    </span>
                    <TrackProgressBar stampIds={trackStampIds(t.id)} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="container mx-auto grid max-w-6xl gap-12 px-4 py-14 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="text-3xl text-ink">Make it stick</h2>
            <p className="mt-2 max-w-md leading-7 text-ink/70">
              {CARDS.length} practice cards cover every lesson. Ones you miss come back the same day; ones you know wait longer each time.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                ["/practice/review", "Review cards", "a few minutes a day"],
                ["/practice/notes", "Read a tasting note", "name the grape a critic is describing"],
                ["/play/blind", "Daily blind guess", "one note, five guesses, the same for everyone"],
              ].map(([href, label, about]) => (
                <li key={href} className="leading-7 text-ink/70">
                  <Link href={href} className="font-semibold text-rose-700 underline underline-offset-4 hover:text-rose-900">
                    {label}
                  </Link>
                  : {about}
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-10">
            <div>
              <h2 className="text-3xl text-ink">Ask the sommelier</h2>
              <p className="mb-4 mt-2 leading-7 text-ink/70">Suggestions come from 111,567 real reviews, not from thin air.</p>
              <AskForm to="/chat" param="prompt" label="Your wine question" placeholder="What goes with…" button="Ask" />
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                {PROMPTS.map((p) => (
                  <li key={p}>
                    <Link href={`/chat?prompt=${encodeURIComponent(p)}`} className="text-rose-700 underline underline-offset-4 hover:text-rose-900">
                      {p}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="mb-4 text-3xl text-ink">Look up a bottle</h2>
              <AskForm to="/explore" param="q" label="Wine, winery or place" placeholder="Winery, wine or place" button="Search" />
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
