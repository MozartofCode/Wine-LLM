import { roughPrice } from "@/lib/wine-format"
import { describe, expect, it } from "vitest"
import { readFilters, writeFilters } from "@/lib/explore-params"

const roundTrip = (query: string) => writeFilters(readFilters(new URLSearchParams(query))).toString()

describe("explorer address", () => {
  it("keeps every filter", () => {
    const query = "q=ridge&variety=Merlot&variety=Malbec&country=US&price_min=10&price_max=40&sort=price_asc&page=3"
    expect(roundTrip(query)).toBe(query)
  })

  it("keeps grape names that contain commas whole", () => {
    expect(readFilters(new URLSearchParams("variety=Corvina%2C+Rondinella%2C+Molinara")).varieties).toEqual(["Corvina, Rondinella, Molinara"])
  })

  it("ignores defaults and nonsense", () => {
    expect(roundTrip("sort=points_desc&page=1")).toBe("")
    expect(roundTrip("page=99999")).toBe("page=100")
    expect(roundTrip("sort=drop&page=-4&price_min=abc&price_max=-5&variety=")).toBe("")
  })
})

describe("rough prices", () => {
  it("rounds to a friendly number with a ~ sign", () => {
    expect(roughPrice(11)).toBe("~$10")
    expect(roughPrice(13)).toBe("~$15")
    expect(roughPrice(4)).toBe("~$5")
    expect(roughPrice(117)).toBe("~$120")
    expect(roughPrice(1480)).toBe("~$1,500")
  })
})
