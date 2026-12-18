"use client"

import { track } from "@/lib/analytics"
import {
  MAX_SAVED,
  MAX_TASTINGS,
  cleanSaved,
  cleanTastings,
  tastingFromWine,
  tastingsFromTried,
  type SavedWine,
  type Tasting,
  type WineRef,
} from "@/lib/cellar"
import { cleanNight, type Night } from "@/lib/night"
import { cleanCards, review, type CardState, type Grade } from "@/lib/study/srs"

// Everything a visitor "owns" lives in their browser. They can also save a copy
// to open on another device, see lib/profile.ts.
// Every read/write is wrapped so private windows or blocked storage just
// fall back to a fresh, in-memory state instead of crashing the page.

const KEY = "pour-decisions:progress:v1"

export interface BlindResult {
  guesses: string[]
  solved: boolean
  done: boolean
}

/** One day's three small things: a lesson, a few review cards and a game. */
export interface FlightDay {
  day: string
  lesson: boolean
  cards: number
  play: boolean
}

export const FLIGHT_CARDS = 5

export interface Progress {
  streak: { count: number; best: number; lastDay: string | null }
  daysPlayed: string[]
  blind: Record<string, BlindResult>
  sipsRead: string[]
  stamps: string[]
  highScores: Record<string, number>
  /** Wines to try. */
  saved: SavedWine[]
  /** The tasting journal, oldest first. */
  tastings: Tasting[]
  /** The Tasting Night being played, if any. */
  night: Night | null
  nightsHosted: number
  /** Spaced-repetition state per study card, see lib/study. */
  cards: Record<string, CardState>
  /** The latest day's flight. An older day counts as nothing poured yet. */
  flight: FlightDay | null
  /** Days on which all three parts were done. */
  flights: string[]
}

const EMPTY: Progress = {
  streak: { count: 0, best: 0, lastDay: null },
  daysPlayed: [],
  blind: {},
  sipsRead: [],
  stamps: [],
  highScores: {},
  saved: [],
  tastings: [],
  night: null,
  nightsHosted: 0,
  cards: {},
  flight: null,
  flights: [],
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [])
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v != null && !Array.isArray(v)
const count = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : 0)

/** Fills gaps from older versions, and drops anything damaged: progress can come from a link or a file. */
export function withDefaults(raw: unknown): Progress {
  const p = isObject(raw) ? raw : {}
  const streak = isObject(p.streak) ? p.streak : {}
  const journal = cleanTastings(p.tastings)
  return {
    streak: { count: count(streak.count), best: count(streak.best), lastDay: typeof streak.lastDay === "string" ? streak.lastDay : null },
    daysPlayed: strings(p.daysPlayed),
    blind: Object.fromEntries(
      Object.entries(isObject(p.blind) ? p.blind : {}).flatMap(([key, b]) =>
        isObject(b) ? [[key, { guesses: strings(b.guesses), solved: b.solved === true, done: b.done === true }]] : [],
      ),
    ),
    sipsRead: strings(p.sipsRead),
    stamps: [...new Set(strings(p.stamps))],
    highScores: Object.fromEntries(Object.entries(isObject(p.highScores) ? p.highScores : {}).map(([game, n]) => [game, count(n)])),
    saved: cleanSaved(p.saved),
    tastings: [...tastingsFromTried(p.tried).filter((t) => !journal.some((j) => j.wineId === t.wineId)), ...journal],
    night: cleanNight(p.night),
    nightsHosted: count(p.nightsHosted),
    cards: cleanCards(p.cards),
    flight:
      isObject(p.flight) && typeof p.flight.day === "string"
        ? { day: p.flight.day, lesson: p.flight.lesson === true, cards: count(p.flight.cards), play: p.flight.play === true }
        : null,
    flights: [...new Set(strings(p.flights))].sort().slice(-400),
  }
}

let memory: Progress = structuredClone(EMPTY)
const listeners = new Set<() => void>()

export function localDayKey(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function previousDayKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number)
  return localDayKey(new Date(y, m - 1, d - 1))
}

export function loadProgress(): Progress {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return memory
    memory = withDefaults(JSON.parse(raw))
  } catch {
    // storage unavailable or corrupted — keep the in-memory copy
  }
  return memory
}

/** True while a backup is being loaded, so old achievements aren't announced as new. */
export let importing = false

function save(next: Progress, isImport = false) {
  memory = next
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // ignore — progress just won't survive a reload
  }
  importing = isImport
  listeners.forEach((fn) => fn())
  importing = false
}

/** True while progress from the server is being put in place, so it isn't sent straight back. */
export let applying = false

export function applyProgress(next: Progress) {
  applying = true
  save(next, true)
  applying = false
}

export function clearProgress() {
  applyProgress(structuredClone(EMPTY))
}

export function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function updateProgress(mutate: (p: Progress) => Progress) {
  save(mutate(structuredClone(loadProgress())))
}

function mondayOf(key: string): string {
  const [y, m, d] = key.split("-").map(Number)
  const weekday = (new Date(y, m - 1, d).getDay() + 6) % 7
  return localDayKey(new Date(y, m - 1, d - weekday))
}

/** Is today the first active day of its week (Monday to Sunday), and was there an earlier active week? */
export function weekStatus(daysPlayed: string[], today: string): { firstThisWeek: boolean; returning: boolean } {
  const monday = mondayOf(today)
  return { firstThisWeek: !daysPlayed.some((d) => d >= monday), returning: daysPlayed.some((d) => d < monday) }
}

/** Call when the visitor finishes any daily activity. Counts once per local day. */
export function markDailyActivity() {
  // Worked out here from the days already kept for the streak: without cookies
  // or accounts, the analytics service can't tell who came back.
  const week = weekStatus(loadProgress().daysPlayed, localDayKey())
  updateProgress((p) => {
    const today = localDayKey()
    if (p.streak.lastDay === today) return p
    const continued = p.streak.lastDay === previousDayKey(today)
    const count = continued ? p.streak.count + 1 : 1
    return {
      ...p,
      streak: { count, best: Math.max(p.streak.best, count), lastDay: today },
      daysPlayed: [...p.daysPlayed, today].slice(-400),
    }
  })
  if (week.firstThisWeek) {
    track("weekly_active")
    if (week.returning) track("weekly_returning")
  }
}

/** A streak is still "alive" if the visitor played today or yesterday. */
export function currentStreak(p: Progress): number {
  const today = localDayKey()
  if (p.streak.lastDay === today || p.streak.lastDay === previousDayKey(today)) return p.streak.count
  return 0
}

export function addStamp(id: string) {
  const { stamps } = loadProgress()
  if (stamps.includes(id)) return
  updateProgress((p) => ({ ...p, stamps: [...p.stamps, id] }))
  track("lesson_completed", { lesson: id })
  if (stamps.length === 0) track("activated")
}

/** Record one answer to a study card, from a review or a lesson quiz. */
export function reviewCard(id: string, grade: Grade) {
  updateProgress((p) => ({ ...p, cards: { ...p.cards, [id]: review(p.cards[id], grade, localDayKey()) } }))
}

export function recordHighScore(game: string, score: number): boolean {
  let isNew = false
  updateProgress((p) => {
    if ((p.highScores[game] ?? 0) >= score) return p
    isNew = true
    return { ...p, highScores: { ...p.highScores, [game]: score } }
  })
  return isNew
}

/** Adds a wine to "to try", or takes it off. */
export function toggleSaved(wine: WineRef) {
  const saving = !loadProgress().saved.some((w) => w.id === wine.id)
  updateProgress((p) => ({
    ...p,
    saved: saving
      ? [
          ...p.saved,
          { id: wine.id, title: wine.title, country: wine.country, variety: wine.variety, price: wine.price ?? null, at: localDayKey() },
        ].slice(-MAX_SAVED)
      : p.saved.filter((w) => w.id !== wine.id),
  }))
  if (saving) track("wine_saved")
}

/** Adds or updates a journal entry. A wine you've now tasted leaves the "to try" list. */
export function saveTasting(tasting: Tasting) {
  const isNew = !loadProgress().tastings.some((t) => t.id === tasting.id)
  updateProgress((p) => ({
    ...p,
    tastings: isNew ? [...p.tastings, tasting].slice(-MAX_TASTINGS) : p.tastings.map((t) => (t.id === tasting.id ? tasting : t)),
    saved: p.saved.filter((w) => w.id !== tasting.wineId),
  }))
  if (isNew) track("tasting_saved", { described: tasting.aromas.length > 0 })
}

/** "I tried this": an entry without notes, which can be filled in later. */
export function logWine(wine: WineRef) {
  if (loadProgress().tastings.some((t) => t.wineId === wine.id)) return
  saveTasting(tastingFromWine(wine, localDayKey()))
}

export function removeTasting(id: string) {
  updateProgress((p) => ({ ...p, tastings: p.tastings.filter((t) => t.id !== id) }))
}

export function setNight(night: Night | null) {
  const before = loadProgress().night
  const finished = night?.phase === "results" && before?.phase !== "results"
  updateProgress((p) => ({ ...p, night, nightsHosted: p.nightsHosted + (finished ? 1 : 0) }))
  if (finished) track("night_finished", { theme: night.theme, guests: night.guests.length })
}

/** Compact, URL-safe export so visitors can move their progress to another device. */
export function exportProgressCode(): string {
  const json = JSON.stringify(loadProgress())
  const bytes = new TextEncoder().encode(json)
  let bin = ""
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

export function importProgressCode(code: string): boolean {
  try {
    const b64 = code.trim().replace(/-/g, "+").replace(/_/g, "/")
    const bin = atob(b64 + "===".slice((b64.length + 3) % 4))
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    return importProgressJson(new TextDecoder().decode(bytes))
  } catch {
    return false
  }
}

/** Replaces everything with a backup. False, and nothing changed, if it isn't one of ours. */
export function importProgressJson(json: string): boolean {
  try {
    const parsed: unknown = JSON.parse(json)
    if (!isObject(parsed) || !("streak" in parsed)) return false
    save(withDefaults(parsed), true)
    return true
  } catch {
    return false
  }
}
