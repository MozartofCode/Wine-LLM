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
