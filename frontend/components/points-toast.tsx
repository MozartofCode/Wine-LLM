"use client"

import { useEffect, useRef, useState } from "react"
import { importing, loadProgress, subscribe } from "@/lib/progress"
import { earnedBadges, levelFor, pointsFor } from "@/lib/rewards"

interface News {
  title: string
  detail: string
}

const SHOW_MS = 4500
const snapshot = () => {
  const p = loadProgress()
  return { points: pointsFor(p), badges: new Set(earnedBadges(p).map((b) => b.id)), flights: p.flights.length }
}

/** Says what was just earned, by comparing progress before and after each change. */
export function PointsToast() {
  const [news, setNews] = useState<News | null>(null)
  const before = useRef<ReturnType<typeof snapshot> | null>(null)

  useEffect(() => {
    before.current = snapshot()
    let timer: ReturnType<typeof setTimeout> | undefined
    const stop = subscribe(() => {
      const prev = before.current!
      const now = snapshot()
      before.current = now
      const gained = now.points - prev.points
      const badge = earnedBadges(loadProgress()).find((b) => !prev.badges.has(b.id))
      if (importing || (gained <= 0 && !badge)) return

      const [was, is] = [levelFor(prev.points), levelFor(now.points)]
      const points = gained > 0 ? `${gained} points` : ""
      if (badge) setNews({ title: `New badge: ${badge.name}`, detail: [badge.how, points].filter(Boolean).join(". ") })
      else if (now.flights > prev.flights) setNews({ title: "Today's flight is finished", detail: `${gained} points. A new one is poured tomorrow` })
      else if (is.number > was.number) setNews({ title: `Level ${is.number}: ${is.name}`, detail: `${now.points} points so far` })
      // Every card would be too chatty; a lesson, a game or a first activity of the day is worth a word.
      else if (gained >= 5) setNews({ title: `${gained} points`, detail: is.next ? `${is.next.pointsLeft} more to ${is.next.name}` : "Top level" })
      else return
      clearTimeout(timer)
      timer = setTimeout(() => setNews(null), SHOW_MS)
    })
    return () => {
      stop()
      clearTimeout(timer)
    }
  }, [])

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-30 flex justify-center px-4 md:bottom-6 print:hidden">
      {news && (
        <div key={news.title} className="rounded-2xl bg-bottle-900 px-5 py-3 text-white shadow-xl duration-300 animate-in slide-in-from-bottom-4">
          <p className="font-semibold">{news.title}</p>
          <p className="text-sm text-bottle-100">{news.detail}</p>
        </div>
      )}
    </div>
  )
}
