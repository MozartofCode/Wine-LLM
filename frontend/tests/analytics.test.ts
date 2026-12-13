import { describe, expect, it } from "vitest"
import { cleanPayload, cleanUrl } from "@/lib/analytics"
import { filterAdded, readFilters } from "@/lib/explore-params"
import { weekStatus } from "@/lib/progress"

describe("what leaves the browser", () => {
  it("drops questions, searches, places and transfer codes", () => {
    expect(cleanUrl("https://x.com/chat?prompt=wine+for+my+divorce")).toBe("https://x.com/chat")
    expect(cleanUrl("https://x.com/near?lat=41.01&lng=28.97")).toBe("https://x.com/near")
    expect(cleanUrl("https://x.com/passport#import=eyJzdHJlYWsi")).toBe("https://x.com/passport")
  })

  it("keeps campaign tags only", () => {
    expect(cleanUrl("https://x.com/explore?q=ridge&utm_source=reddit&ref=hn")).toBe("https://x.com/explore?utm_source=reddit&ref=hn")
  })

  it("cleans the referrer too", () => {
    const sent = cleanPayload({ n: "pageview", u: "https://x.com/", d: "x.com", r: "https://x.com/chat?prompt=secret" })
    expect(sent.r).toBe("https://x.com/chat")
    expect(cleanPayload({ n: "pageview", u: "https://x.com/", d: "x.com", r: null }).r).toBeNull()
  })
})

describe("active weeks", () => {
  // 2026-12-14 is a Monday.
  it("counts a browser once per Monday-to-Sunday week", () => {
    expect(weekStatus([], "2026-12-14")).toEqual({ firstThisWeek: true, returning: false })
    expect(weekStatus(["2026-12-14"], "2026-12-20")).toEqual({ firstThisWeek: false, returning: false })
  })

  it("calls it returning after activity in any earlier week, across a year end", () => {
    expect(weekStatus(["2026-12-13"], "2026-12-14")).toEqual({ firstThisWeek: true, returning: true })
    expect(weekStatus(["2026-12-31"], "2027-01-03").firstThisWeek).toBe(false)
    expect(weekStatus(["2026-12-31"], "2027-01-04")).toEqual({ firstThisWeek: true, returning: true })
  })
})

describe("explorer filter use", () => {
  it("counts adding a filter, not removing one or paging", () => {
    const before = readFilters(new URLSearchParams("variety=Merlot"))
    expect(filterAdded(before, { varieties: ["Merlot", "Malbec"] })).toBe("grape")
    expect(filterAdded(before, { varieties: [] })).toBeNull()
    expect(filterAdded(before, { q: "" })).toBeNull()
    expect(filterAdded(before, { priceMax: "30" })).toBe("price")
    expect(filterAdded(before, { page: 2 })).toBeNull()
  })
})
