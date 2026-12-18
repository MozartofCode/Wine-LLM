import Link from "next/link"
import { AskForm } from "@/components/ask-form"
import { Glass } from "@/components/glass"
import { NextSteps } from "@/components/home/next-step"
import { TastingMat } from "@/components/learn/tasting-mat"
import { TrackProgressBar } from "@/components/learn/track-progress"
import { Nav } from "@/components/nav"
import { NightCard } from "@/components/play/night-card"
import { TRACKS, trackHref, trackStampIds } from "@/content/learn"
import { textLink } from "@/lib/button-styles"

const PROMPTS = ["A good red under $15", "What goes with spicy food?", "What is tannin?"]

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <section className="container mx-auto grid max-w-6xl items-center gap-8 px-4 py-9 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-16">
          <div>
            <h1 className="text-[2.5rem] leading-[1.08] text-ink sm:text-6xl">Learn wine, one grape at a time</h1>
            <p className="mb-7 mt-4 max-w-lg text-lg leading-8 text-ink/75">Five-minute lessons and quick games. All free.</p>
            <NextSteps />
          </div>
          <TastingMat />
        </section>

        <section aria-labelledby="ask-title" className="border-y border-ink/10 bg-white">
          <div className="container mx-auto grid max-w-6xl items-center gap-x-12 gap-y-4 px-4 py-9 lg:grid-cols-[1fr_1.6fr]">
            <h2 id="ask-title" className="text-2xl text-ink sm:text-3xl">
              Ask the wine guide
            </h2>
            <div>
              <AskForm to="/chat" param="prompt" label="Your wine question" placeholder="A grape, a place or a dish" button="Ask" />
              <ul className="mt-3 flex flex-wrap gap-2">
                {PROMPTS.map((p) => (
                  <li key={p}>
                    <Link
                      href={`/chat?prompt=${encodeURIComponent(p)}`}
                      className="block rounded-full border border-ink/15 px-3.5 py-1.5 text-sm font-medium text-ink/80 hover:border-ink/40 hover:text-ink"
                    >
                      {p}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <div className="container mx-auto grid max-w-6xl gap-4 px-4 pt-10 lg:grid-cols-2 lg:pt-14">
          <section className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-3xl bg-amber-100 p-6 text-amber-950 sm:p-8">
            <div className="min-w-0 flex-1 basis-64">
              <h2 className="text-2xl sm:text-3xl">Glass in hand?</h2>
              <p className="mt-2 max-w-lg leading-7">Say what you see, smell and feel. The guide shows which grape it&apos;s most like.</p>
              <Link href="/taste" className="mt-5 inline-flex rounded-full bg-amber-950 px-6 py-3 font-semibold text-white hover:bg-amber-900">
                Start tasting
              </Link>
            </div>
            <Glass color="#7A1836" className="hidden h-24 w-24 sm:block" />
          </section>
          <NightCard />
        </div>

        <section className="container mx-auto max-w-6xl px-4 pb-6 pt-12 lg:pt-16" aria-labelledby="course-title">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 id="course-title" className="text-3xl text-ink">
              The course
            </h2>
            <Link href="/learn" className={textLink}>
              See the whole path
            </Link>
          </div>
          <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            {TRACKS.map((t) => (
              <li key={t.id}>
                <Link href={trackHref(t.id)} className="group flex h-full flex-col justify-between gap-5 rounded-2xl border border-ink/10 bg-white p-4 hover:border-ink/40">
                  <span className="font-semibold leading-snug text-ink group-hover:underline">{t.title}</span>
                  <TrackProgressBar stampIds={trackStampIds(t.id)} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  )
}
