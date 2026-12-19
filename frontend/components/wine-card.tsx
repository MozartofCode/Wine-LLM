import Link from "next/link"
import type { Wine } from "@/lib/types"
import { Glass, STYLE_COLORS } from "@/components/glass"
import { SaveButton } from "@/components/save-button"
import { getWineCategory } from "@/lib/wine-visual"
import { shortWineTitle, roughPrice } from "@/lib/wine-format"

/** The whole card opens the wine; the bookmark sits above that link. */
export function WineCard({ wine }: { wine: Wine }) {
  const place = [wine.province, wine.country].filter(Boolean).join(", ")

  return (
    <article className="group relative flex h-full gap-3.5 rounded-2xl border border-ink/10 bg-white p-4 transition-colors hover:border-ink/40">
      <Glass color={STYLE_COLORS[getWineCategory(wine.variety)]} className="mt-0.5 h-10 w-10 shrink-0" />
      <div className="min-w-0 flex-1">
        <h3 title={wine.title} className="line-clamp-2 font-semibold leading-snug text-ink">
          <Link href={`/wine/${wine.id}`} className="after:absolute after:inset-0 after:rounded-2xl group-hover:underline">
            {shortWineTitle(wine.title)}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-1 text-sm text-ink/65">{[wine.variety || "Wine", place].filter(Boolean).join(", ")}</p>
        <p className="mt-1.5 line-clamp-1 text-sm text-ink/75">{wine.description}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end justify-between gap-2">
        <span className="relative z-10">
          <SaveButton wine={wine} />
        </span>
        {wine.price != null && <span className="font-semibold text-ink">{roughPrice(wine.price)}</span>}
      </div>
    </article>
  )
}
