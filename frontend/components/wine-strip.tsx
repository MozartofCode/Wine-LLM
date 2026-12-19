import Link from "next/link"
import { Glass, STYLE_COLORS } from "@/components/glass"
import type { Wine } from "@/lib/types"
import { shortWineTitle, roughPrice } from "@/lib/wine-format"
import { getWineCategory } from "@/lib/wine-visual"

/** A row of small wine links. Scrolls sideways when it doesn't fit. */
export function WineStrip({ wines }: { wines: Wine[] }) {
  if (wines.length === 0) return null

  return (
    <ul className="flex snap-x gap-3 overflow-x-auto pb-2">
      {wines.map((wine) => (
        <li key={wine.id} className="w-60 shrink-0 snap-start">
          <Link href={`/wine/${wine.id}`} className="group flex h-full flex-col rounded-2xl border border-ink/10 bg-white p-4 hover:border-ink/40">
            <span className="flex items-center justify-between">
              <Glass color={STYLE_COLORS[getWineCategory(wine.variety)]} className="h-8 w-8" />
              {wine.price != null && <span className="text-sm font-semibold text-ink">{roughPrice(wine.price)}</span>}
            </span>
            <span title={wine.title} className="mt-3 line-clamp-2 text-sm font-semibold text-ink group-hover:underline">
              {shortWineTitle(wine.title)}
            </span>
            <span className="mt-1 line-clamp-1 text-sm text-ink/65">{[wine.variety, wine.country].filter(Boolean).join(", ")}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
