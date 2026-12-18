"use client"

import { track } from "@/lib/analytics"
import { FLIGHT_CARDS, loadProgress, localDayKey, updateProgress, type FlightDay, type Progress } from "@/lib/progress"
import { nextLesson } from "@/lib/study/next-lesson"
import { PATH } from "@/lib/study/path"
import { buildSession } from "@/lib/study/session"

// The daily habit: one lesson, a few review cards, one game. Three small pours
// make a flight. Nothing here involves drinking.

export type FlightPart = "lesson" | "cards" | "play"

export interface FlightPartView {
  id: FlightPart
  /** One word for the glass. */
  label: string
  title: string
  about: string
  href: string
  done: boolean
  color: string
}

export interface FlightView {
  parts: FlightPartView[]
  done: number
  finished: boolean
  /** The first part still to do. */
  next: FlightPartView | null
}

const STEPS = PATH.flatMap((s) => s.steps)

function dayNumber(key: string): number {
  const [y, m, d] = key.split("-").map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000)
}

export function flightOn(p: Progress, today = localDayKey()): FlightDay {
  return p.flight?.day === today ? p.flight : { day: today, lesson: false, cards: 0, play: false }
}

export function flightView(p: Progress, today = localDayKey()): FlightView {
  const f = flightOn(p, today)
  const upNext = nextLesson(p.stamps)
  // With the course finished, a lesson check to retake, a different one each day.
  const lesson = upNext ?? STEPS[dayNumber(today) % STEPS.length]
  const left = FLIGHT_CARDS - f.cards
  // Some days nothing is due and nothing is new. That isn't the learner's fault.
  const nothingToReview = left > 0 && buildSession(p.cards, p.stamps, today).length === 0

  const parts: FlightPartView[] = [
    {
      id: "lesson",
      label: "Learn",
      title: f.lesson ? "Lesson done" : lesson.title.replace(/ \(.*\)$/, ""),
      about: f.lesson ? "Another one if you like" : upNext ? `${p.stamps.length ? "Next lesson" : "First lesson"}${lesson.minutes ? `, ${lesson.minutes} min` : ""}` : "Retake a lesson check",
      href: lesson.href,
      done: f.lesson,
      color: "#7A1836",
    },
    {
      id: "cards",
      label: "Recall",
      title: nothingToReview ? "No cards due today" : left > 0 && left < FLIGHT_CARDS ? `${left} more ${left === 1 ? "card" : "cards"}` : `Review ${FLIGHT_CARDS} cards`,
      about: "So it sticks",
      href: "/practice/review?flight=1",
      done: left <= 0 || nothingToReview,
      color: "#E3CE72",
    },
    {
      id: "play",
      label: "Play",
      title: "Guess today's grape",
      about: "Or any other game",
      href: "/play/blind",
      done: f.play,
      color: "#EBA08F",
    },
  ]
  const done = parts.filter((x) => x.done).length
  return { parts, done, finished: done === parts.length, next: parts.find((x) => !x.done) ?? null }
}

/** Call when a part of today's flight happens: a passed lesson check, an answered review card, a finished game. */
export function pourFlight(part: FlightPart) {
  const today = localDayKey()
  const before = flightOn(loadProgress(), today)
  if (part === "lesson" ? before.lesson : part === "play" ? before.play : before.cards >= FLIGHT_CARDS) return
  const flight: FlightDay = {
    day: today,
    lesson: before.lesson || part === "lesson",
    play: before.play || part === "play",
    cards: before.cards + (part === "cards" ? 1 : 0),
  }
  updateProgress((p) => ({ ...p, flight }))
  const p = loadProgress()
  if (flightView(p, today).finished && !p.flights.includes(today)) {
    updateProgress((q) => ({ ...q, flights: [...q.flights, today].slice(-400) }))
    track("flight_finished")
  }
}

/** Monday to Sunday of this week, and whether each was a learning day. */
export function weekOf(daysPlayed: string[], today = localDayKey()): { key: string; letter: string; played: boolean; isToday: boolean; ahead: boolean }[] {
  const [y, m, d] = today.split("-").map(Number)
  const weekday = (new Date(y, m - 1, d).getDay() + 6) % 7
  const played = new Set(daysPlayed)
  return ["M", "T", "W", "T", "F", "S", "S"].map((letter, i) => {
    const key = localDayKey(new Date(y, m - 1, d - weekday + i))
    return { key, letter, played: played.has(key), isToday: key === today, ahead: key > today }
  })
}
