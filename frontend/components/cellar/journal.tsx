"use client"

import Link from "next/link"
import { STYLE_COLORS, Glass } from "@/components/glass"
import { RatingDots } from "@/components/rating-input"
import { primary, secondary, textLink } from "@/lib/button-styles"
import { formatDay, shortWineTitle } from "@/lib/wine-format"
import { type SavedWine, type Tasting } from "@/lib/cellar"
import { logWine, removeTasting, toggleSaved } from "@/lib/progress"
import { getWineCategory } from "@/lib/wine-visual"

const small = "rounded-full border border-ink/25 bg-white px-4 py-2 text-sm font-semibold text-ink hover:border-ink/50"

function Empty({ title, children, actions }: { title: string; children: string; actions: [href: string, label: string][] }) {
  return (
    <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
      <h2 className="text-2xl text-ink">{title}</h2>
      <p className="mt-2 max-w-lg leading-7 text-ink/70">{children}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        {actions.map(([href, label], i) => (
          <Link key={href} href={href} className={i === 0 ? primary : secondary}>
            {label}
          </Link>
        ))}
      </div>
    </div>
  )
}

export function ToTry({ saved }: { saved: SavedWine[] }) {
  if (saved.length === 0) {
    return (
      <Empty
        title="Nothing saved yet"
        actions={[
          ["/chat", "Ask for a suggestion"],
          ["/explore", "Search wines"],
        ]}
      >
        Press the bookmark on any wine and it waits here, ready for the next time you are in a shop.
      </Empty>
    )
  }
  return (
    <ul className="divide-y divide-ink/10 rounded-3xl border border-ink/10 bg-white">
      {[...saved].reverse().map((w) => (
        <li key={w.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:px-6">
          <Glass color={STYLE_COLORS[getWineCategory(w.variety)]} />
          <div className="min-w-0 flex-1 basis-48">
            <Link href={`/wine/${w.id}`} className="font-semibold text-ink hover:underline">
              {shortWineTitle(w.title)}
            </Link>
            <p className="text-sm text-ink/65">{[w.variety, w.country, w.price != null && `$${Math.round(w.price)} in 2017`].filter(Boolean).join(", ")}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => logWine(w)} className={small}>
              I tried it
            </button>
            <button type="button" onClick={() => toggleSaved(w)} className={small} aria-label={`Remove ${shortWineTitle(w.title)}`}>
              Remove
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Journal({ tastings }: { tastings: Tasting[] }) {
  if (tastings.length === 0) {
    return (
      <Empty title="Your first page is blank" actions={[["/taste", "Taste with the guide"]]}>
        Next time you have a glass in hand, open the guide. It asks what you see, smell and taste, and keeps the answers here.
      </Empty>
    )
  }
  return (
    <>
      <Link href="/taste" className={primary}>
        Taste with the guide
      </Link>
      <ul className="mt-5 divide-y divide-ink/10 rounded-3xl border border-ink/10 bg-white">
        {[...tastings].reverse().map((t) => (
          <li key={t.id} className="flex gap-4 p-4 sm:px-6 sm:py-5">
            <Glass color={STYLE_COLORS[t.style]} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="font-semibold text-ink">
                  {t.wineId != null ? (
                    <Link href={`/wine/${t.wineId}`} className="hover:underline">
                      {shortWineTitle(t.name)}
                    </Link>
                  ) : (
                    t.name
                  )}
                </h3>
                <span className="text-sm text-ink/65">{formatDay(t.at)}</span>
              </div>
              <p className="text-sm text-ink/65">{[t.variety, t.country].filter(Boolean).join(", ")}</p>
              {t.rating && (
                <p className="mt-2">
                  <RatingDots rating={t.rating} color={STYLE_COLORS[t.style]} />
                </p>
              )}
              {t.aromas.length > 0 && <p className="mt-1 text-ink/80">Smelled of {t.aromas.join(", ")}</p>}
              {t.note && <p className="mt-1 whitespace-pre-wrap leading-7 text-ink/80">{t.note}</p>}
              <p className="mt-2 flex gap-5 text-sm">
                <Link href={`/taste?entry=${t.id}`} className={textLink} aria-label={`Edit ${shortWineTitle(t.name)}`}>
                  {t.rating || t.aromas.length ? "Edit" : "Add rating and notes"}
                </Link>
                <button
                  type="button"
                  onClick={() => window.confirm(`Delete "${shortWineTitle(t.name)}" from your journal?`) && removeTasting(t.id)}
                  className="text-ink/65 underline underline-offset-4 hover:text-ink"
                  aria-label={`Delete ${shortWineTitle(t.name)}`}
                >
                  Delete
                </button>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
