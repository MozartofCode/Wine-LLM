"use client"

import { Nav } from "@/components/nav"

export default function WineError({ reset }: { reset: () => void }) {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-xl px-4 py-20">
        <h1 className="text-4xl text-ink">This wine didn&apos;t load</h1>
        <p className="mt-3 text-lg leading-8 text-ink/75">We couldn&apos;t reach the wine catalog. The page is still here, so try again in a moment.</p>
        <button type="button" onClick={reset} className="mt-6 rounded-full bg-rose-700 px-6 py-3 font-semibold text-white hover:bg-rose-800">
          Try again
        </button>
      </main>
    </>
  )
}
