"use client"

import Link from "next/link"
import { STYLE_COLORS } from "@/components/glass"
import type { SavedWine, Tasting } from "@/lib/cellar"
import { shortWineTitle } from "@/lib/wine-format"
import { getWineCategory } from "@/lib/wine-visual"

interface Bottle {
  key: string
  href: string
  label: string
  color: string
  tasted: boolean
}

const WIDE = 9
const PAIR = WIDE * 2 - 1 // a row of nine with eight resting between them
const MIN_SLOTS = PAIR + WIDE
const MAX_SLOTS = PAIR * 2 + WIDE

/** Bottles lying in a rack, seen from the front. The newest are on top, as they would be. */
export function Rack({ saved, tastings }: { saved: SavedWine[]; tastings: Tasting[] }) {
  const bottles: Bottle[] = [
    ...tastings.map((t) => ({
      key: t.id,
      href: t.wineId != null ? `/wine/${t.wineId}` : `/taste?entry=${t.id}`,
      label: `${shortWineTitle(t.name)}, tasted`,
      color: STYLE_COLORS[t.style],
      tasted: true,
    })),
    ...saved.map((w) => ({
      key: `saved-${w.id}`,
      href: `/wine/${w.id}`,
      label: `${shortWineTitle(w.title)}, to try`,
      color: STYLE_COLORS[getWineCategory(w.variety)],
      tasted: false,
    })),
  ].slice(-MAX_SLOTS)

  // Rows fill from the bottom: nine, then eight in the gaps, then nine.
  const rows: (Bottle | null)[][] = []
  for (let start = 0; start < Math.max(bottles.length, MIN_SLOTS); ) {
    const size = rows.length % 2 === 0 ? WIDE : WIDE - 1
    rows.unshift(Array.from({ length: size }, (_, i) => bottles[start + i] ?? null))
    start += size
  }

  return (
    <div className="rounded-3xl bg-bottle-900 px-3 pb-4 pt-5 sm:px-6 sm:pb-6 sm:pt-7">
      <ul className="mx-auto max-w-2xl" aria-label="Your rack">
        {rows.map((row, r) => (
          <li key={rows.length - r} className={r > 0 ? "-mt-[1.1%]" : ""}>
            <ul className="flex justify-center">
              {row.map((b, i) => (
                <li key={b?.key ?? i} className="w-[11.1%] p-[0.35%]" aria-hidden={b ? undefined : true}>
                  {b ? (
                    <Link href={b.href} title={b.label} aria-label={b.label} className="block transition-transform duration-150 hover:scale-110">
                      <BottleEnd color={b.color} tasted={b.tasted} />
                    </Link>
                  ) : (
                    <svg viewBox="0 0 40 40" className="block w-full">
                      <circle cx="20" cy="20" r="18.5" fill="#0C231C" stroke="#2A6450" strokeOpacity="0.45" />
                    </svg>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm text-bottle-100">
        <span className="flex items-center gap-2">
          <span className="h-4 w-4"><BottleEnd color="#C39DAA" tasted /></span> Tasted
        </span>
        <span className="flex items-center gap-2">
          <span className="h-4 w-4"><BottleEnd color="#C39DAA" tasted={false} /></span> To try
        </span>
      </p>
    </div>
  )
}

/** Tasted bottles show the wine; untouched ones still have their foil cap. */
function BottleEnd({ color, tasted }: { color: string; tasted: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className="block w-full" aria-hidden>
      <circle cx="20" cy="20" r="18.5" fill="#173F32" stroke="#4E8B75" strokeWidth="1.2" />
      {tasted ? <circle cx="20" cy="20" r="13.5" fill={color} /> : <circle cx="20" cy="20" r="12" fill="none" stroke={color} strokeWidth="3.5" />}
      <path d="M8.5 17a12 12 0 0 1 8.5-8.5" fill="none" stroke="white" strokeOpacity="0.5" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}
