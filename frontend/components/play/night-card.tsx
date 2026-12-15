"use client"

import Link from "next/link"
import { Glass } from "@/components/glass"
import { useProgress } from "@/lib/use-progress"

/** The way into Tasting Night, or back to one already going. */
export function NightCard() {
  const night = useProgress()?.night
  const going = night != null && night.phase !== "results"
  return (
    <section className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-3xl bg-rose-900 p-6 text-white sm:p-8">
      <div className="min-w-0 flex-1 basis-80">
        <h2 className="text-2xl sm:text-3xl">{going ? "Your Tasting Night is waiting" : "Host a Tasting Night"}</h2>
        <p className="mt-2 max-w-lg leading-7 text-rose-100">
          {going
            ? `${night.guests.join(", ")} are still in it.`
            : "Hide the bottles, pass one phone around, and find out which of your friends can really taste the difference."}
        </p>
        <Link href="/night" className="mt-5 inline-flex rounded-full bg-white px-6 py-3 font-semibold text-rose-900 hover:bg-rose-100">
          {going ? "Carry on" : "Plan a night"}
        </Link>
      </div>
      <ul className="flex gap-2 sm:gap-3" aria-hidden>
        {["A", "B", "C", "D"].map((bag, i) => (
          <li key={bag} className="flex flex-col items-center gap-2 font-display text-xl">
            <Glass color={["#A02A47", "#E6D27C", "#4E0D24", "#EBA08F"][i]} className="h-12 w-12 sm:h-14 sm:w-14" />
            {bag}
          </li>
        ))}
      </ul>
    </section>
  )
}
