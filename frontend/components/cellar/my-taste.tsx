"use client"

import Link from "next/link"
import { Glass, grapeColor } from "@/components/glass"
import { primary } from "@/lib/button-styles"
import { TRAITS, type Tasting, type Trait } from "@/lib/cellar"
import { grapeName } from "@/lib/study/notes"
import { MIN_LIKED, tasteProfile, tastePrompt } from "@/lib/taste-profile"

const ENDS: Record<Trait, [name: string, low: string, high: string]> = {
  body: ["Body", "Light", "Full"],
  acidity: ["Acidity", "Soft", "Crisp"],
  tannin: ["Tannin", "Smooth", "Grippy"],
  sweetness: ["Sweetness", "Dry", "Sweet"],
}

const sentence = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : words[0])

export function MyTaste({ tastings }: { tastings: Tasting[] }) {
  const profile = tasteProfile(tastings)

  if (!profile) {
    const liked = tastings.filter((t) => (t.rating ?? 0) >= 4).length
    return (
      <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
        <h2 className="text-2xl text-ink">We don&apos;t know your taste yet</h2>
        <p className="mt-2 max-w-lg leading-7 text-ink/70">
          Rate {MIN_LIKED} wines 4 or 5 in your journal and this page will describe what they have in common. You have {liked} so far.
          There&apos;s no hurry.
        </p>
        <Link href="/cellar?tab=journal" className={`${primary} mt-5`}>
          Open my journal
        </Link>
      </div>
    )
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
        <h2 className="text-2xl leading-snug text-ink">
          {profile.words.length > 0
            ? `You like ${profile.color ? `${profile.color}s` : "wines"} that are ${sentence(profile.words)}`
            : `You like ${profile.color ? `${profile.color}s of every kind` : "a bit of everything"}`}
        </h2>
        <p className="mt-2 leading-7 text-ink/70">
          From {profile.liked} wines you rated 4 or 5. Where you wrote nothing, we used what the grape is usually like.
        </p>
        <dl className="mt-6 space-y-5">
          {TRAITS.map((t) => {
            const value = profile.structure[t]
            if (value == null) return null
            const [name, low, high] = ENDS[t]
            return (
              <div key={t}>
                <dt className="font-semibold text-ink">{name}</dt>
                <dd>
                  <span className="sr-only">{value.toFixed(1)} of 5</span>
                  <span className="relative mt-2 block h-1.5 rounded-full bg-rose-100" aria-hidden>
                    <span className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-rose-700 ring-1 ring-rose-700" style={{ left: `${((value - 1) / 4) * 100}%` }} />
                  </span>
                  <span className="mt-2 flex justify-between text-sm text-ink/65" aria-hidden>
                    <span>{low}</span>
                    <span>{high}</span>
                  </span>
                </dd>
              </div>
            )
          })}
        </dl>
        {profile.aromas.length > 0 && <p className="mt-6 text-ink/80">You keep finding {sentence(profile.aromas)}.</p>}
      </section>

      <section className="flex flex-col rounded-3xl bg-bottle-800 p-6 text-white sm:p-8">
        <h2 className="text-2xl">{profile.tryNext.length > 0 ? "Try these next" : "You've been everywhere"}</h2>
        <p className="mt-2 leading-7 text-bottle-100">
          {profile.tryNext.length > 0
            ? "Grapes built like the wines you love that aren't in your journal yet."
            : "You've tasted every course grape that fits your taste. The wine guide can take it from here."}
        </p>
        <ul className="mb-8 mt-5 space-y-4">
          {profile.tryNext.map((g) => (
            <li key={g.slug} className="flex items-center gap-4">
              <Glass color={grapeColor(g.slug)} className="h-12 w-12" />
              <span>
                <Link href={`/learn/grapes/${g.slug}`} className="text-lg font-semibold underline-offset-4 hover:underline">
                  {grapeName(g)}
                </Link>
                <span className="block text-bottle-100">{g.signature}</span>
              </span>
            </li>
          ))}
        </ul>
        <Link href={`/chat?prompt=${encodeURIComponent(tastePrompt(profile))}`} className="mt-auto self-start rounded-full bg-white px-6 py-3 font-semibold text-bottle-900 hover:bg-bottle-100">
          Ask for bottles that fit
        </Link>
      </section>
    </div>
  )
}
