"use client"

import { VARIETY_TO_GRAPE_SLUG } from "@/content/learn/grapes"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Checkbox } from "@/components/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { WineCard } from "@/components/wine-card"
import { ExploreTools } from "@/components/explore-tools"
import { Nav } from "@/components/nav"
import type { Wine } from "@/lib/types"
import { API_URL } from "@/lib/api"
import { track } from "@/lib/analytics"
import { MAX_PAGE, SORTS, filterAdded, readFilters, writeFilters, type ExploreFilters, type Sort } from "@/lib/explore-params"
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react"

const PAGE_SIZE = 24

interface MultiSelectPopoverProps {
  label: string
  options: string[]
  selected: string[]
  onChange: (next: string[]) => void
  searchable?: boolean
}

function MultiSelectPopover({ label, options, selected, onChange, searchable }: MultiSelectPopoverProps) {
  const [search, setSearch] = useState("")
  const filtered = searchable && search.trim()
    ? options.filter((o) => o.toLowerCase().includes(search.toLowerCase()))
    : options

  function toggle(option: string) {
    onChange(selected.includes(option) ? selected.filter((o) => o !== option) : [...selected, option])
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="mt-1 w-full justify-start truncate font-normal">
          {selected.length > 0 ? `${label} (${selected.length})` : `All ${label.toLowerCase()}`}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-2" align="start">
        {searchable && (
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${label.toLowerCase()}...`}
            className="mb-2"
          />
        )}
        <div className="max-h-64 overflow-y-auto space-y-1">
          {filtered.map((option) => (
            <label
              key={option}
              className="flex items-center gap-2 rounded px-1.5 py-1.5 text-sm hover:bg-paper cursor-pointer"
            >
              <Checkbox checked={selected.includes(option)} onCheckedChange={() => toggle(option)} />
              {option}
            </label>
          ))}
          {filtered.length === 0 && <p className="text-sm text-gray-500 px-1.5 py-1">No matches.</p>}
        </div>
      </PopoverContent>
    </Popover>
  )
}

const TYPING_PAUSE_MS = 350

/** A text box that tells the page about changes once typing pauses. */
function usePausedInput(value: string, onChange: (v: string) => void) {
  const [text, setText] = useState(value)
  const [sent, setSent] = useState(value)

  // The address changed elsewhere (back button, "clear"): show that instead.
  if (value !== sent) {
    setSent(value)
    if (value !== text.trim()) setText(value)
  }

  useEffect(() => {
    if (text.trim() === value) return
    const timer = setTimeout(() => {
      setSent(text.trim())
      onChange(text.trim())
    }, TYPING_PAUSE_MS)
    return () => clearTimeout(timer)
  }, [text, value, onChange])

  return [text, setText] as const
}

export function ExploreContent() {
  const searchParams = useSearchParams()
  const query = searchParams.toString()
  const filters = useMemo(() => readFilters(new URLSearchParams(query)), [query])

  const [options, setOptions] = useState<{ varieties: string[]; countries: string[] }>({ varieties: [], countries: [] })
  const [result, setResult] = useState<{ wines: Wine[]; total: number } | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [showFilters, setShowFilters] = useState(false)

  const update = useCallback((change: Partial<ExploreFilters>) => {
    // Read the live address: two quick changes must not undo each other.
    const current = readFilters(new URLSearchParams(window.location.search))
    const next = writeFilters({ ...current, page: 1, ...change }).toString()
    window.history.pushState(null, "", next ? `/explore?${next}` : "/explore")
    const filter = filterAdded(current, change)
    if (filter) track("explore_filter_used", { filter })
  }, [])

  const [q, setQ] = usePausedInput(filters.q, useCallback((v: string) => update({ q: v }), [update]))
  const [priceMin, setPriceMin] = usePausedInput(filters.priceMin, useCallback((v: string) => update({ priceMin: v }), [update]))
  const [priceMax, setPriceMax] = usePausedInput(filters.priceMax, useCallback((v: string) => update({ priceMax: v }), [update]))

  useEffect(() => {
    fetch(`${API_URL}/api/wines/filters`)
      .then((r) => r.json())
      .then((data) => setOptions({ varieties: data.varieties || [], countries: data.countries || [] }))
      .catch(() => {})
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const params = writeFilters(filters)
    params.set("page_size", String(PAGE_SIZE))
    setResult(null)
    setFailed(false)

    fetch(`${API_URL}/api/wines?${params}`, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status))
        return r.json()
      })
      .then((data) => setResult({ wines: data.wines, total: data.total }))
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [filters, attempt])

  const { varieties, countries, page } = filters
  const total = result?.total ?? 0
  const totalPages = Math.min(Math.max(Math.ceil(total / PAGE_SIZE), 1), MAX_PAGE)
  const lessonSlug = varieties.length === 1 ? VARIETY_TO_GRAPE_SLUG[varieties[0]] : undefined

  const chips = [
    ...varieties.map((v) => ({ label: v, remove: () => update({ varieties: varieties.filter((x) => x !== v) }) })),
    ...countries.map((c) => ({ label: c, remove: () => update({ countries: countries.filter((x) => x !== c) }) })),
  ]
  const isFiltered = writeFilters({ ...filters, page: 1, sort: "points_desc" }).toString() !== ""

  function goTo(next: number) {
    update({ page: next })
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="min-h-screen">
      <Nav />
      <ExploreTools />

      <main className="container mx-auto max-w-6xl px-4 py-7 sm:py-10">
        <h1 className="text-3xl text-ink sm:text-4xl">Explore wines</h1>

        <div className="mt-5 rounded-3xl border border-ink/10 bg-white p-4 sm:p-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/50" aria-hidden />
            <Input
              type="search"
              value={q}
              maxLength={100}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by winery, wine, grape or place"
              aria-label="Search wines"
              className="h-12 pl-11 text-base"
            />
          </div>
          <button
            type="button"
            aria-expanded={showFilters}
            onClick={() => setShowFilters(!showFilters)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-ink/20 py-2.5 font-semibold text-ink sm:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            {showFilters ? "Hide filters" : "Filters and sorting"}
          </button>
          <div className={`mt-4 grid-cols-2 gap-4 sm:grid sm:grid-cols-5 ${showFilters ? "grid" : "hidden"}`}>
            <div>
              <Label>Grape or blend</Label>
              <MultiSelectPopover label="Varieties" options={options.varieties} selected={varieties} onChange={(v) => update({ varieties: v })} searchable />
            </div>
            <div>
              <Label>Country</Label>
              <MultiSelectPopover label="Countries" options={options.countries} selected={countries} onChange={(c) => update({ countries: c })} searchable />
            </div>
            <div>
              <Label htmlFor="price-min">Min price</Label>
              <Input id="price-min" type="number" min={0} placeholder="$0" className="mt-1" value={priceMin} onChange={(e) => setPriceMin(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="price-max">Max price</Label>
              <Input id="price-max" type="number" min={0} placeholder="Any" className="mt-1" value={priceMax} onChange={(e) => setPriceMax(e.target.value)} />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <Label htmlFor="sort">Sort by</Label>
              <Select value={filters.sort} onValueChange={(v) => update({ sort: v as Sort })}>
                <SelectTrigger id="sort" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SORTS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="mb-5 mt-5 flex flex-wrap items-center gap-2">
          <p className="mr-2 text-ink/70" aria-live="polite">
            {failed ? "" : result ? `${total.toLocaleString("en-US")} ${total === 1 ? "wine" : "wines"}` : "Searching…"}
          </p>
          {chips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.remove}
              aria-label={`Remove ${chip.label}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-white px-3 py-1 text-sm text-ink hover:border-ink/50"
            >
              {chip.label}
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          ))}
          {isFiltered && (
            <button
              type="button"
              onClick={() => window.history.pushState(null, "", "/explore")}
              className="text-sm font-medium text-rose-700 underline underline-offset-4 hover:text-rose-900"
            >
              Clear all
            </button>
          )}
        </div>

        {lessonSlug && (
          <Link
            href={`/learn/grapes/${lessonSlug}`}
            className="mb-6 block rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950 hover:bg-amber-100"
          >
            New to {varieties[0]}? <span className="font-semibold underline underline-offset-4">Take the 3-minute lesson</span>
          </Link>
        )}

        {failed ? (
          <div className="rounded-3xl border border-ink/10 bg-white p-8 text-center">
            <p className="text-lg font-semibold text-ink">The wine list didn&apos;t load</p>
            <p className="mt-1 text-ink/70">Your search is fine; we couldn&apos;t reach the catalog.</p>
            <Button onClick={() => setAttempt((n) => n + 1)} className="mt-4 bg-rose-700 hover:bg-rose-800">
              Try again
            </Button>
          </div>
        ) : !result ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-2xl" />
            ))}
          </div>
        ) : result.wines.length === 0 ? (
          <div className="rounded-3xl border border-ink/10 bg-white p-8 text-center">
            <p className="text-lg font-semibold text-ink">No wines match</p>
            <p className="mt-1 text-ink/70">
              {filters.q ? "Try fewer words, or only the winery's name." : "Try removing a filter or widening the price range."}
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {result.wines.map((wine) => (
              <WineCard key={wine.id} wine={wine} />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-4">
            <Button variant="outline" disabled={page <= 1} onClick={() => goTo(page - 1)}>
              <ChevronLeft className="mr-1 h-4 w-4" /> Previous
            </Button>
            <span className="text-sm text-ink/70">
              Page {page} of {totalPages}
            </span>
            <Button variant="outline" disabled={page >= totalPages} onClick={() => goTo(page + 1)}>
              Next <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </nav>
        )}
        {page >= MAX_PAGE && <p className="mt-3 text-center text-sm text-ink/70">The list stops here. Add a filter to see other wines.</p>}
      </main>
    </div>
  )
}
