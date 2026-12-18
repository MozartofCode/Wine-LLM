import { init, track as send, type PlausibleRequestPayload } from "@plausible-analytics/tracker"

// Cookieless counts through Plausible, off unless NEXT_PUBLIC_PLAUSIBLE_DOMAIN is set.
// Every event and what it means is described in docs/METRICS.md.

/** The only things that can be sent. Never add text a visitor typed, or anything that points to one person. */
export interface AnalyticsEvents {
  chat_message_sent: { from: "typed" | "suggestion" | "refine" | "link" }
  quiz_completed: undefined
  lesson_completed: { lesson: string }
  flight_finished: undefined
  blind_guess_played: { solved: boolean; guesses: number }
  blind_guess_shared: undefined
  compare_used: undefined
  explore_filter_used: { filter: "name" | "grape" | "country" | "price" | "sort" }
  review_completed: { cards: number; missed: number }
  note_practice_answered: { correct: boolean }
  wine_saved: undefined
  tasting_saved: { described: boolean }
  night_finished: { theme: string; guests: number }
  profile_created: undefined
  profile_opened: undefined
  activated: undefined
  weekly_active: undefined
  weekly_returning: undefined
}

const CAMPAIGN_PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref", "source"]

/**
 * Our addresses can hold a chat question, a wine search, a place, or someone's
 * whole progress (the transfer link). Only the path and campaign tags may leave.
 */
export function cleanUrl(href: string): string {
  try {
    const url = new URL(href)
    const kept = new URLSearchParams()
    for (const key of CAMPAIGN_PARAMS) {
      const value = url.searchParams.get(key)
      if (value) kept.set(key, value)
    }
    return url.origin + url.pathname + (kept.size > 0 ? `?${kept}` : "")
  } catch {
    return ""
  }
}

function cleanReferrer(href: string): string | null {
  return cleanUrl(href).split("?")[0] || null
}

export function cleanPayload(payload: PlausibleRequestPayload): PlausibleRequestPayload {
  return { ...payload, u: cleanUrl(payload.u), r: payload.r ? cleanReferrer(payload.r) : null }
}

let started = false

/** Starts page view counting. Safe to call more than once; returns whether analytics is on. */
export function startAnalytics(): boolean {
  const domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN
  if (!domain || typeof window === "undefined") return false
  if (!started) {
    started = true
    const endpoint = process.env.NEXT_PUBLIC_PLAUSIBLE_ENDPOINT || undefined
    // Visits to localhost count only when they go to an endpoint you chose, so
    // development never pollutes the real numbers.
    init({ domain, endpoint, captureOnLocalhost: endpoint != null, logging: false, transformRequest: cleanPayload })
  }
  return true
}

export function track<E extends keyof AnalyticsEvents>(
  event: E,
  ...[props]: AnalyticsEvents[E] extends undefined ? [] : [props: AnalyticsEvents[E]]
) {
  try {
    if (startAnalytics()) send(event, { props })
  } catch {
    // counting must never break the page
  }
}
