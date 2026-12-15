import Link from "next/link"
import type { Wine } from "@/lib/types"
import { Glass, STYLE_COLORS } from "@/components/glass"
import { SaveButton } from "@/components/save-button"
import { getWineCategory } from "@/lib/wine-visual"
import { shortWineTitle } from "@/lib/wine-format"

/** The whole card opens the wine; the bookmark sits above that link. */
export function WineCard({ wine }: { wine: Wine }) {
  const region = [wine.region_1, wine.province, wine.country].filter(Boolean).join(", ")

  return (
    <article className="group relative flex h-full flex-col rounded-2xl border border-ink/10 bg-white p-5 transition-colors hover:border-ink/40">
      <div className="flex items-center gap-3">
        <Glass color={STYLE_COLORS[getWineCategory(wine.variety)]} />
        {wine.price != null && <span className="text-lg font-semibold text-ink">${wine.price.toFixed(0)}</span>}
        <span className="relative z-10 ml-auto">
          <SaveButton wine={wine} />
        </span>
      </div>
      <h3 title={wine.title} className="mt-3 line-clamp-2 font-semibold leading-snug text-ink">
        <Link href={`/wine/${wine.id}`} className="after:absolute after:inset-0 after:rounded-2xl group-hover:underline">
          {shortWineTitle(wine.title)}
        </Link>
      </h3>
      <p className="mt-1 line-clamp-1 text-sm text-ink/65">{[wine.variety || "Wine", region].filter(Boolean).join(", ")}</p>
      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink/75">{wine.description}</p>
    </article>
  )
}
