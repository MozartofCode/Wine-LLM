import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Progress } from "@/lib/progress"

const day = "2026-12-10"
const wine = (id: number, at = day) => ({ id, title: `Wine ${id}`, country: null, variety: null, price: 10, at })
const taste = (id: string, wineId: number | null = null) => ({ id, at: day, wineId, name: id, style: "red" })

/** A pretend server with the same rules as the database functions. */
const server = { rows: new Map<string, { nickname: string; progress: unknown; version: number }>(), down: false, calls: [] as string[], onSave: () => {} }
const CODE = "maple-river-candle-stone-violet-harbor"

async function fakeFetch(url: string, init: RequestInit) {
  if (server.down) throw new TypeError("offline")
  const action = url.split("/api/profile")[1]
  const body = JSON.parse(init.body as string)
  server.calls.push(action)
  const reply = (status: number, data: unknown) => ({ status, json: async () => structuredClone(data) })
  if (action === "") {
    server.rows.set(CODE, { nickname: body.nickname, progress: body.progress, version: 1 })
    return reply(201, { code: CODE, nickname: body.nickname, version: 1 })
  }
  const row = server.rows.get(body.code.toLowerCase().match(/[a-z]+/g).join("-"))
  if (!row) return reply(404, { error: "no such code", gone: true })
  if (action === "/load") return reply(200, row)
  if (action === "/delete") return (server.rows.delete(body.code), reply(200, { ok: true }))
  if (row.version !== body.version) return reply(409, { ...row, conflict: true })
  Object.assign(row, { progress: body.progress, nickname: body.nickname, version: row.version + 1 })
  server.onSave()
  return reply(200, { version: row.version })
}

/** A browser of its own: fresh storage and freshly loaded code. */
async function device() {
  const store = new Map<string, string>()
  const localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) }
  const use = () => vi.stubGlobal("window", { localStorage })
  use()
  vi.resetModules()
  const progress = await import("@/lib/progress")
  const profile = await import("@/lib/profile")
  return { use, store, ...progress, ...profile }
}

beforeEach(() => {
  server.rows.clear()
  server.calls = []
  server.down = false
  server.onSave = () => {}
  vi.stubGlobal("fetch", fakeFetch)
})

const change = (d: Awaited<ReturnType<typeof device>>, f: (p: Progress) => Progress) => {
  d.updateProgress(f)
  const key = "pour-decisions:profile:v1"
  d.store.set(key, JSON.stringify({ ...JSON.parse(d.store.get(key)!), unsaved: true }))
}

describe("a saved profile", () => {
  it("opens on a second device, however the code is typed", async () => {
    const a = await device()
    a.addStamp("lesson:taste/aromas")
    expect(await a.createProfile("Sam")).toBeNull()
    const b = await device()
    expect(await b.openProfile(" Maple River candle stone VIOLET harbor")).toBeNull()
    expect(b.loadProgress().stamps).toEqual(["lesson:taste/aromas"])
    expect(b.loadProfile()).toMatchObject({ code: CODE, nickname: "Sam", unsaved: false })
  })

  it("never sends the names from a Tasting Night", async () => {
    const a = await device()
    const { startNight } = await import("@/lib/night")
    a.setNight(startNight("reds", 3, 15, ["Maya", "Alex"]))
    await a.createProfile("Sam")
    expect(JSON.stringify(server.rows.get(CODE))).not.toContain("Maya")
    await a.sync()
    expect(a.loadProgress().night?.guests).toEqual(["Maya", "Alex"])
  })

  it("keeps what both devices did at the same time", async () => {
    const a = await device()
    a.addStamp("one")
    await a.createProfile("Sam")
    const b = await device()
    await b.openProfile(CODE)
    change(b, (p) => ({ ...p, stamps: [...p.stamps, "from b"] }))
    await b.sync()
    a.use()
    change(a, (p) => ({ ...p, stamps: [...p.stamps, "from a"] }))
    await a.sync()
    expect(a.loadProgress().stamps.sort()).toEqual(["from a", "from b", "one"])
    expect(a.loadProfile()).toMatchObject({ unsaved: false, version: 3 })
    b.use()
    await b.sync()
    expect(b.loadProgress().stamps.sort()).toEqual(["from a", "from b", "one"])
  })

  it("passes on a removed wine when only one device changed", async () => {
    const a = await device()
    a.updateProgress((p) => ({ ...p, saved: [wine(1), wine(2)] }))
    await a.createProfile("Sam")
    const b = await device()
    await b.openProfile(CODE)
    change(b, (p) => ({ ...p, saved: p.saved.filter((w) => w.id !== 1) }))
    await b.sync()
    a.use()
    await a.sync()
    expect(a.loadProgress().saved.map((w) => w.id)).toEqual([2])
  })

  it("also saves what happens while a save is on its way", async () => {
    const a = await device()
    await a.createProfile("Sam")
    change(a, (p) => ({ ...p, stamps: ["first"] }))
    let once = true
    server.onSave = () => {
      if (once) a.updateProgress((p) => ({ ...p, stamps: [...p.stamps, "second"] }))
      once = false
    }
    await a.sync()
    expect((server.rows.get(CODE)!.progress as Progress).stamps).toEqual(["first", "second"])
    expect(a.loadProfile()!.unsaved).toBe(false)
  })

  it("loses nothing offline, and won't sign out with unsaved work", async () => {
    const a = await device()
    await a.createProfile("Sam")
    change(a, (p) => ({ ...p, stamps: ["offline"] }))
    server.down = true
    await a.sync()
    expect(await a.signOut()).toContain("nothing was removed")
    expect(a.loadProgress().stamps).toEqual(["offline"])
    server.down = false
    expect(await a.signOut()).toBeNull()
    expect(a.loadProfile()).toBeNull()
    expect(a.isEmpty(a.loadProgress())).toBe(true)
    expect((server.rows.get(CODE)!.progress as Progress).stamps).toEqual(["offline"])
  })

  it("deleting removes the server's copy but not the browser's", async () => {
    const a = await device()
    a.addStamp("one")
    await a.createProfile("Sam")
    expect(await a.deleteProfile()).toBeNull()
    expect(server.rows.size).toBe(0)
    expect(a.loadProgress().stamps).toEqual(["one"])
  })

  it("only an explicit answer makes a browser forget its code", async () => {
    const a = await device()
    await a.createProfile("Sam")
    vi.stubGlobal("fetch", async () => ({ status: 404, json: async () => ({ error: "Not found" }) }))
    await a.sync()
    expect(a.loadProfile()?.code).toBe(CODE)
    vi.stubGlobal("fetch", fakeFetch)
    server.rows.clear()
    await a.sync()
    expect(a.loadProfile()).toBeNull()
  })

  it("says what went wrong with a wrong code and changes nothing", async () => {
    const a = await device()
    a.addStamp("mine")
    expect(await a.openProfile("not a code")).toBe("no such code")
    expect(a.loadProgress().stamps).toEqual(["mine"])
  })
})

describe("merging", () => {
  it("prefers the fuller copy and drops tasted wines from the to-try list", async () => {
    const { withDefaults } = await device()
    const { mergeProgress } = await import("@/lib/merge-progress")
    const a = withDefaults({
      streak: { count: 2, best: 2, lastDay: "2026-12-10" },
      saved: [wine(1), wine(2)],
      tastings: [taste("x")],
      highScores: { map: 3 },
      blind: { d: { guesses: ["A"], solved: false, done: false } },
      cards: { c: { box: 1, due: day, right: 1, wrong: 0 } },
    })
    const b = withDefaults({
      streak: { count: 1, best: 9, lastDay: "2026-12-12" },
      saved: [wine(3)],
      tastings: [taste("y", 1), taste("x")],
      highScores: { map: 5, other: 1 },
      blind: { d: { guesses: ["A", "B"], solved: true, done: true } },
      cards: { c: { box: 3, due: day, right: 4, wrong: 1 } },
    })
    for (const m of [mergeProgress(a, b), mergeProgress(b, a)]) {
      expect(m.streak).toEqual({ count: 1, best: 9, lastDay: "2026-12-12" })
      expect(m.saved.map((w) => w.id).sort()).toEqual([2, 3])
      expect(m.tastings.map((t) => t.id).sort()).toEqual(["x", "y"])
      expect(m.highScores).toEqual({ map: 5, other: 1 })
      expect(m.blind.d.solved).toBe(true)
      expect(m.cards.c.box).toBe(3)
    }
  })
})
