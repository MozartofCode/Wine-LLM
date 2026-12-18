"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { ChevronDown, Search } from "lucide-react"
import { GLOSSARY } from "@/lib/daily"
import { termAnchor } from "@/lib/learn/anchor"

const sorted = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term))

/** Words to scan, each opening to its meaning. `pages` has a link for each term with a page of its own. */
export function GlossaryList({ pages }: { pages: Record<string, string> }) {
  const [q, setQ] = useState("")
  const [open, setOpen] = useState<string | null>(null)
  const needle = q.trim().toLowerCase()
  const results = useMemo(
    () => (needle ? sorted.filter((t) => t.term.toLowerCase().includes(needle) || t.def.toLowerCase().includes(needle)) : sorted),
    [needle],
  )

  // A link from a lesson or a card names its word after the #.
  useEffect(() => {
    const asked = decodeURIComponent(window.location.hash.slice(1))
    const term = sorted.find((t) => termAnchor(t.term) === asked)
    if (!term) return
    setOpen(term.term)
    document.getElementById(asked)?.scrollIntoView()
  }, [])

  return (
    <div>
      <label className="relative block">
        <span className="sr-only">Search the glossary</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search: tannin, brut, terroir"
          className="w-full rounded-full border border-ink/20 bg-white py-3 pl-11 pr-4 text-base outline-none focus:border-ink/50"
        />
      </label>
      <p className="mt-3 text-sm text-ink/65" aria-live="polite">
        {results.length} {results.length === 1 ? "word" : "words"}
      </p>
      <dl className="mt-3 grid items-start gap-2.5 sm:grid-cols-2">
        {results.map((t) => {
          // A search for a few words shows their meanings straight away.
          const shown = open === t.term || (needle !== "" && results.length <= 4)
          return (
            <div key={t.term} id={termAnchor(t.term)} className="scroll-mt-24 rounded-2xl border border-ink/10 bg-white">
              <dt>
                <button type="button" aria-expanded={shown} onClick={() => setOpen(shown ? null : t.term)} className="flex w-full items-center gap-2 px-4 py-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold text-ink">{t.term}</span>
                    <span className="ml-2 text-sm text-ink/60">{t.say}</span>
                  </span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-ink/50 transition-transform ${shown ? "rotate-180" : ""}`} aria-hidden />
                </button>
              </dt>
              <dd hidden={!shown} className="px-4 pb-4">
                <p className="leading-7 text-ink/80">{t.def}</p>
                <p className="mt-1 text-sm italic text-ink/65">“{t.example}”</p>
                {pages[t.term] && (
                  <Link href={pages[t.term]} className="mt-2 inline-block text-sm font-medium text-rose-700 underline underline-offset-4 hover:text-rose-900">
                    More about {t.term}
                  </Link>
                )}
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}
