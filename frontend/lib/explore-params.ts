// The Explorer keeps everything in the address bar, so a search can be
// bookmarked, shared, and survives the back button.

export const SORTS = { points_desc: "Top rated", price_asc: "Price: low to high", price_desc: "Price: high to low" } as const
export type Sort = keyof typeof SORTS

/** The API stops here too: skipping further into 111,567 wines times out. */
export const MAX_PAGE = 100

export interface ExploreFilters {
  q: string
  varieties: string[]
  countries: string[]
  priceMin: string
  priceMax: string
  sort: Sort
  page: number
}

const price = (v: string | null) => (v && /^\d{1,5}$/.test(v) ? v : "")

export function readFilters(params: URLSearchParams): ExploreFilters {
  const sort = params.get("sort") ?? ""
  return {
    q: (params.get("q") ?? "").slice(0, 100),
    varieties: params.getAll("variety").filter(Boolean),
    countries: params.getAll("country").filter(Boolean),
    priceMin: price(params.get("price_min")),
    priceMax: price(params.get("price_max")),
    sort: sort in SORTS ? (sort as Sort) : "points_desc",
    page: Math.min(MAX_PAGE, Math.max(1, parseInt(params.get("page") ?? "1", 10) || 1)),
  }
}

/** Leaves defaults out so links stay short. Also the API's query format. */
export function writeFilters(f: ExploreFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (f.q.trim()) params.set("q", f.q.trim())
  f.varieties.forEach((v) => params.append("variety", v))
  f.countries.forEach((c) => params.append("country", c))
  if (f.priceMin) params.set("price_min", f.priceMin)
  if (f.priceMax) params.set("price_max", f.priceMax)
  if (f.sort !== "points_desc") params.set("sort", f.sort)
  if (f.page > 1) params.set("page", String(f.page))
  return params
}

/** Which filter a change adds, for counting. Removing one or turning the page is not counted. */
export function filterAdded(before: ExploreFilters, change: Partial<ExploreFilters>) {
  if (change.q) return "name"
  if (change.varieties && change.varieties.length > before.varieties.length) return "grape"
  if (change.countries && change.countries.length > before.countries.length) return "country"
  if (change.priceMin || change.priceMax) return "price"
  if (change.sort) return "sort"
  return null
}
