"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Wine } from "lucide-react"
import { track } from "@/lib/analytics"
import { BRAND } from "@/lib/brand"

const OPEN_PAGES = ["/about", "/terms", "/privacy", "/credits"]
const KEY = "pour-decisions:age-ok"

export function AgeGate() {
  const [show, setShow] = useState(false)
  const [declined, setDeclined] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    try {
      if (window.localStorage.getItem(KEY) !== "1") setShow(true)
    } catch {
      setShow(true)
    }
  }, [])

  // People must be able to read what they agree to before they agree to it.
  if (!show || OPEN_PAGES.includes(pathname)) return null

  function confirm() {
    try {
      window.localStorage.setItem(KEY, "1")
    } catch {
      // can't remember the answer; the gate will show again next visit
    }
    setShow(false)
    track("age_confirmed")
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-rose-950/70 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-2xl">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-700">
          <Wine className="h-6 w-6" />
        </span>
        {declined ? (
          <>
            <h2 id="age-gate-title" className="mt-4 text-xl font-bold text-ink">
              Come back a little later
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              This site is about alcohol, so it’s only for people of legal drinking age where they live.
            </p>
          </>
        ) : (
          <>
            <h2 id="age-gate-title" className="mt-4 text-xl font-bold text-ink">
              Are you of legal drinking age?
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              {BRAND} teaches about wine, so we need to check before you come in. That means 21 in the US, and at least 18 elsewhere.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDeclined(true)}
                className="flex-1 rounded-full border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-800 hover:bg-rose-50"
              >
                Not yet
              </button>
              <button
                type="button"
                onClick={confirm}
                autoFocus
                className="flex-1 rounded-full bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800"
              >
                Yes, I am
              </button>
            </div>
            <p className="mt-4 text-sm text-ink/70">
              By entering you agree to the{" "}
              <Link href="/terms" className="underline underline-offset-2 hover:text-ink">
                terms of use
              </Link>
              . Here is our{" "}
              <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
                privacy notice
              </Link>
              .
            </p>
          </>
        )}
      </div>
    </div>
  )
}
