/**
 * Wine titles in this dataset follow "Winery Vintage Name (Appellation)", and
 * the appellation is already shown separately as the region. Stripping it
 * keeps card titles short enough to avoid getting cut off mid-word.
 */
export function shortWineTitle(title: string): string {
  return title.replace(/\s*\([^()]*(?:\([^()]*\)[^()]*)*\)\s*$/, "").trim() || title
}

/** "2026-03-01" as "Mar 1, 2026", without time zones moving it a day. */
export function formatDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" })
}

/**
 * A price as "~$15". The numbers come from reviews collected in 2017, so they
 * are a guide and are shown rounded: to $5 under $100, $10 under $500, $50 above.
 */
export function roughPrice(price: number): string {
  const step = price < 100 ? 5 : price < 500 ? 10 : 50
  return `~$${Math.max(step, Math.round(price / step) * step).toLocaleString("en-US")}`
}
