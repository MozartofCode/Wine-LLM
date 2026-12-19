"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Glass, grapeColor } from "@/components/glass"
import { API_URL } from "@/lib/api"
import { primary, textLink } from "@/lib/button-styles"
import { BAGS, getTheme, nightItems, type Night, type NightItem } from "@/lib/night"
import { setNight } from "@/lib/progress"
import type { Wine } from "@/lib/types"
import { shortWineTitle, roughPrice } from "@/lib/wine-format"

export function Shopping({ night }: { night: Night }) {
  const theme = getTheme(night.theme)!
  const items = nightItems(night)
  return (
    <>
      <h1 className="text-4xl text-ink">{theme.name}</h1>
      <p className="mt-2 text-lg text-ink/75">
        {night.bottles} bottles for {night.guests.join(", ")}.
      </p>

      <h2 className="mt-10 text-2xl text-ink">Shopping list</h2>
      <p className="mt-1 leading-7 text-ink/70">
        Show this in any wine shop; the exact bottle doesn&apos;t matter. The examples come from reviews up to 2017, just to give you the idea.
      </p>
      <ul className="mt-4 divide-y divide-ink/10 rounded-3xl border border-ink/10 bg-white">
        {items.map((item) => (
          <li key={item.id} className="flex gap-4 p-4 sm:p-5">
            <Glass color={grapeColor(item.slug)} />
            <div className="min-w-0">
              <p className="font-semibold text-ink">
                {item.buy}
                {theme.usesBudget && `, up to $${night.budget}`}
              </p>
              <Example item={item} budget={theme.usesBudget ? night.budget : undefined} />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 leading-7 text-ink/75">
        Also bring: {night.bottles} paper bags, a pen, water, something to eat, and a bowl for pouring out. Chill whites and let reds sit
        somewhere cool; the{" "}
        <Link href="/learn/taste/serving" className={textLink}>
          serving lesson
        </Link>{" "}
        explains why.
      </p>

      <h2 className="mt-12 text-2xl text-ink">When everyone is here</h2>
      <ol className="mt-4 list-decimal space-y-3 pl-5 leading-7 text-ink/80 marker:font-semibold marker:text-ink">
        <li>Open the bottles and take off the foil. Put each one in a bag and fold the top around the neck.</li>
        <li>Ask someone to shuffle the bags while nobody looks.</li>
        <li>Now write {BAGS.slice(0, night.bottles).join(", ")} on the bags, in any order. Nobody should know which is which.</li>
        <li>Pour everyone a small taste from each: 2 ounces (60 ml) is enough to play with, and spitting is what professionals do.</li>
      </ol>
      <p className="mt-5 rounded-2xl bg-amber-50 px-5 py-4 leading-7 text-amber-950">
        Sort out everyone&apos;s way home before the first pour. Nobody who drinks should drive.
      </p>

      <button type="button" onClick={() => setNight({ ...night, phase: "taste" })} className={`${primary} mt-8`}>
        Bags are ready, start tasting
      </button>
    </>
  )
}

/** A real bottle that fits. Quietly left out if the catalog can't be reached. */
function Example({ item, budget }: { item: NightItem; budget?: number }) {
  const [wine, setWine] = useState<Wine | null>(null)

  useEffect(() => {
    const params = new URLSearchParams({ variety: item.variety, page_size: "1" })
    if (item.country) params.set("country", item.country)
    if (item.priceMin) params.set("price_min", String(item.priceMin))
    const max = item.priceMax ?? budget
    if (max) params.set("price_max", String(max))
    const controller = new AbortController()
    fetch(`${API_URL}/api/wines?${params}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setWine(data?.wines?.[0] ?? null))
      .catch(() => {})
    return () => controller.abort()
  }, [item, budget])

  return (
    <p className="min-h-6 text-ink/70">
      {wine && (
        <>
          For example{" "}
          <Link href={`/wine/${wine.id}`} target="_blank" className={textLink}>
            {shortWineTitle(wine.title)}
          </Link>
          {wine.price != null && `, ${roughPrice(wine.price)}`}
        </>
      )}
    </p>
  )
}
