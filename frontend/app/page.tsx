import Link from "next/link"
import { AskForm } from "@/components/ask-form"
import { NextSteps } from "@/components/home/next-step"
import { TastingMat } from "@/components/learn/tasting-mat"
import { TrackProgressBar } from "@/components/learn/track-progress"
import { Nav } from "@/components/nav"
import { NightCard } from "@/components/play/night-card"
import { Portrait } from "@/components/taste/portrait"
import { TRACKS, trackHref, trackStampIds } from "@/content/learn"
import { primary, textLink } from "@/lib/button-styles"

const PROMPTS = ["A good red under $15 to bring to dinner", "What goes with spicy food?", "What is tannin?"]

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <section className="container mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-20">
          <div>
            <h1 className="text-[2.6rem] leading-[1.08] text-ink sm:text-6xl">Learn wine, one grape at a time</h1>
            <p className="mb-7 mt-5 max-w-lg text-lg leading-8 text-ink/75">
              Short lessons, quick games and real tasting notes. It&apos;s all free, and nothing is for sale. Start by asking anything.
            </p>
            <AskForm to="/chat" param="prompt" label="Your wine question" placeholder="Ask about a grape, a place or a dish" button="Ask" />
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              {PROMPTS.map((p) => (
                <li key={p}>
                  <Link href={`/chat?prompt=${encodeURIComponent(p)}`} className={textLink}>
                    {p}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <TastingMat />
        </section>

        <NextSteps />

        <section className="container mx-auto grid max-w-6xl items-center gap-x-16 gap-y-6 px-4 py-14 lg:grid-cols-2 lg:py-20">
          <Portrait tasting={{ style: "red", depth: 2, aromas: ["cherry", "plum", "violet", "vanilla", "leather", "black pepper"] }} className="mx-auto w-full max-w-md" />
          <div>
            <h2 className="text-3xl text-ink sm:text-4xl">Know what you&apos;re tasting</h2>
            <p className="mt-3 max-w-md text-lg leading-8 text-ink/75">
              Open the guide with a glass in hand. It asks what you see, smell and feel, then shows which grape your glass looks most like. After a
              few wines you love, it can tell you what they have in common.
            </p>
            <Link href="/taste" className={`${primary} mt-6`}>
              Start tasting
            </Link>
          </div>
        </section>

        <div className="container mx-auto max-w-6xl px-4">
          <NightCard />
        </div>

        <section className="container mx-auto grid max-w-6xl gap-8 px-4 pb-6 pt-14 lg:grid-cols-[1fr_2fr] lg:pt-20">
          <div>
            <h2 className="text-3xl text-ink">The course</h2>
            <p className="mt-2 max-w-xs leading-7 text-ink/70">Short lessons, each with a three-question check. Take them in order or jump around.</p>
            <Link href="/learn" className={`${textLink} mt-3 inline-block`}>
              See the whole path
            </Link>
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
        </section>
      </main>
    </>
  )
}
