"use client"

import Link from "next/link"
import { BookOpen, Check, MapPin, NotebookPen, Plus } from "lucide-react"
import type { Wine } from "@/lib/types"
import { SaveButton } from "@/components/save-button"
import { NEAR_ME } from "@/lib/features"
import { logWine } from "@/lib/progress"
import { useProgress } from "@/lib/use-progress"
import { COUNTRY_TO_REGION_SLUG, VARIETY_TO_GRAPE_SLUG, getLesson } from "@/content/learn"

const pill = "inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition-colors"
const plain = `${pill} border-ink/25 bg-white text-ink hover:border-ink/50`

/** Keep it, taste it, learn about it: what to do with a wine you found. */
export function WineLearnLinks({ wine }: { wine: Wine }) {
  const progress = useProgress()
  const entry = progress?.tastings.find((t) => t.wineId === wine.id)

  const grapeSlug = wine.variety ? VARIETY_TO_GRAPE_SLUG[wine.variety] : undefined
  const regionSlug = wine.country ? COUNTRY_TO_REGION_SLUG[wine.country] : undefined
  const lessons = [grapeSlug && getLesson("grapes", grapeSlug), regionSlug && getLesson("regions", regionSlug)].flatMap((l) => (l ? [l] : []))

  return (
    <div className="mt-6 space-y-4 border-t border-ink/10 pt-5">
      <div className="flex flex-wrap gap-2">
        {!entry && <SaveButton wine={wine} large />}
        {entry ? (
          <Link href="/cellar?tab=journal" className={`${pill} border-bottle-800 bg-bottle-800 text-white hover:bg-bottle-900`}>
            <Check className="h-4 w-4" aria-hidden /> In your journal
          </Link>
        ) : (
          <button type="button" disabled={!progress} onClick={() => logWine(wine)} className={plain}>
            <Plus className="h-4 w-4" aria-hidden /> I tried this
          </button>
        )}
        <Link href={entry ? `/taste?entry=${entry.id}` : `/taste?wine=${wine.id}`} className={plain}>
          <NotebookPen className="h-4 w-4" aria-hidden /> {entry ? "Add tasting notes" : "Taste it with the guide"}
        </Link>
      </div>
      {(lessons.length > 0 || NEAR_ME) && (
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {lessons.map((l) => (
            <Link key={l.slug} href={`/learn/${l.track}/${l.slug}`} className="inline-flex items-center gap-1.5 font-medium text-rose-700 underline underline-offset-4 hover:text-rose-900">
              <BookOpen className="h-4 w-4" aria-hidden /> Learn about {l.title.split(" /")[0]}
            </Link>
          ))}
          {NEAR_ME && (
            <Link href="/near?type=shop" className="inline-flex items-center gap-1.5 font-medium text-rose-700 underline underline-offset-4 hover:text-rose-900">
              <MapPin className="h-4 w-4" aria-hidden /> Find a wine shop near you
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
