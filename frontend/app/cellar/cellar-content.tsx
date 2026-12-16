"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { Backup } from "@/components/cellar/backup"
import { Journal, ToTry } from "@/components/cellar/journal"
import { MyTaste } from "@/components/cellar/my-taste"
import { ProgressTab } from "@/components/cellar/progress-tab"
import { Rack } from "@/components/cellar/rack"
import { ProfileCard } from "@/components/profile/profile-card"
import { primary, secondary } from "@/lib/button-styles"
import { importProgressCode } from "@/lib/progress"
import { useProgress } from "@/lib/use-progress"

const TABS = { try: "To try", journal: "Journal", taste: "My taste", progress: "Progress" }
type Tab = keyof typeof TABS
const isTab = (t: string | null): t is Tab => t != null && t in TABS

export function CellarContent() {
  const progress = useProgress()
  const params = useSearchParams()
  const [code, setCode] = useState<string | null>(null)
  const [message, setMessage] = useState("")

  // The transfer code travels after the #, which browsers never send to a server.
  useEffect(() => {
    const match = window.location.hash.match(/^#import=(.+)$/)
    if (match) setCode(match[1])
  }, [])

  if (!progress) return <div className="mt-8 h-96 animate-pulse rounded-3xl bg-white" />

  const asked = params.get("tab")
  const tab: Tab = isTab(asked) ? asked : "try"
  const tasted = progress.tastings.length
  const countries = new Set(progress.tastings.flatMap((t) => (t.country ? [t.country] : []))).size

  function closeImport() {
    setCode(null)
    window.history.replaceState(null, "", "/cellar")
  }

  return (
    <>
      <p className="mt-2 text-lg text-ink/75">
        {tasted === 0 && progress.saved.length === 0
          ? "A place for the wines you want to try and the ones you've tasted."
          : `${tasted} tasted${countries > 0 ? ` from ${countries} ${countries === 1 ? "country" : "countries"}` : ""}, ${progress.saved.length} to try.`}
      </p>

      {code && (
        <div className="mt-6 rounded-3xl border border-amber-300 bg-amber-50 p-5 text-amber-950" role="alert">
          <p className="font-semibold">Move a cellar into this browser?</p>
          <p className="mt-1">This replaces everything saved here with what is in the link.</p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => {
                setMessage(importProgressCode(code) ? "Your cellar is here." : "That link didn't work. Copy it again from your other device.")
                closeImport()
              }}
              className={primary}
            >
              Replace and import
            </button>
            <button type="button" onClick={closeImport} className={secondary}>
              Cancel
            </button>
          </div>
        </div>
      )}
      <p role="status" className="mt-4 font-medium text-bottle-800 empty:hidden">
        {message}
      </p>

      <div className="mt-6">
        <Rack saved={progress.saved} tastings={progress.tastings} />
      </div>

      <nav aria-label="My Cellar" className="mb-6 mt-8 flex gap-6 overflow-x-auto border-b border-ink/15">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <Link
            key={t}
            href={t === "try" ? "/cellar" : `/cellar?tab=${t}`}
            scroll={false}
            aria-current={tab === t ? "page" : undefined}
            className={`shrink-0 border-b-2 pb-3 font-medium ${tab === t ? "border-rose-700 text-ink" : "border-transparent text-ink/65 hover:text-ink"}`}
          >
            {TABS[t]}
          </Link>
        ))}
      </nav>

      {tab === "try" && <ToTry saved={progress.saved} />}
      {tab === "journal" && <Journal tastings={progress.tastings} />}
      {tab === "taste" && <MyTaste tastings={progress.tastings} />}
      {tab === "progress" && <ProgressTab progress={progress} />}

      <ProfileCard />
      <Backup />
    </>
  )
}
