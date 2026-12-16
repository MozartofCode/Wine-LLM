"use client"

import { track } from "@/lib/analytics"
import { API_URL } from "@/lib/api"
import { mergeProgress } from "@/lib/merge-progress"
import { applyProgress, applying, clearProgress, loadProgress, subscribe, withDefaults, type Progress } from "@/lib/progress"

// A saved profile is a nickname and a code, no password or email. The browser stays
// the main copy; the server holds one to open elsewhere. Each save names the version
// it is based on, so two devices can't silently overwrite each other.

const KEY = "pour-decisions:profile:v1"
const ASKED = "pour-decisions:save-asked"
const SAVE_AFTER_MS = 3000
const CHECK_EVERY_MS = 30_000
const OFFLINE = "We couldn't reach the server. Your progress is still safe in this browser."

export interface Profile {
  code: string
  nickname: string
  version: number
  /** Something here isn't on the server yet. */
  unsaved: boolean
}

let memory: Profile | null = null
const listeners = new Set<() => void>()

export function loadProfile(): Profile | null {
  try {
    const p = JSON.parse(window.localStorage.getItem(KEY) ?? "null")
    memory = p && typeof p.code === "string" && typeof p.nickname === "string" && Number.isInteger(p.version) ? p : null
  } catch {
    // storage unavailable: the copy in memory lasts until the page closes
  }
  return memory
}

function setProfile(next: Profile | null) {
  memory = next
  try {
    if (next) window.localStorage.setItem(KEY, JSON.stringify(next))
    else window.localStorage.removeItem(KEY)
  } catch {
    // as above
  }
  listeners.forEach((fn) => fn())
}

export function subscribeProfile(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function wasAsked(): boolean {
  try {
    return window.localStorage.getItem(ASKED) === "1"
  } catch {
    return true // better not to ask than to ask on every visit
  }
}

export function dontAskAgain() {
  try {
    window.localStorage.setItem(ASKED, "1")
  } catch {
    // nothing to remember it with
  }
}

/** What goes to the server: not the Tasting Night, which holds friends' names. */
function toSend(p: Progress) {
  return { ...p, night: undefined }
}

export function isEmpty(p: Progress): boolean {
  return p.stamps.length + p.saved.length + p.tastings.length + p.daysPlayed.length + Object.keys(p.cards).length + Object.keys(p.blind).length === 0
}

type Reply = { status: number; data: Record<string, unknown> }

async function post(action: string, body: object): Promise<Reply> {
  try {
    const res = await fetch(`${API_URL}/api/profile${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    return { status: res.status, data: await res.json().catch(() => ({})) }
  } catch {
    return { status: 0, data: {} }
  }
}

const problem = (r: Reply) => (typeof r.data.error === "string" ? r.data.error : OFFLINE)

/** Each returns null when it worked, or what to tell the visitor. */
export async function createProfile(nickname: string): Promise<string | null> {
  const sent = loadProgress()
  const r = await post("", { nickname, progress: toSend(sent) })
  if (r.status !== 201) return problem(r)
  setProfile({ code: r.data.code as string, nickname: r.data.nickname as string, version: 1, unsaved: changed(sent) })
  track("profile_created")
  return null
}

export async function openProfile(code: string): Promise<string | null> {
  const r = await post("/load", { code })
  if (r.status !== 200) return problem(r)
  const mine = loadProgress()
  const theirs = withDefaults(r.data.progress)
  const fresh = isEmpty(mine)
  applyProgress(fresh ? { ...theirs, night: mine.night } : mergeProgress(mine, theirs))
  setProfile({
    code: (code.toLowerCase().match(/[a-z]+/g) ?? []).join("-"),
    nickname: r.data.nickname as string,
    version: r.data.version as number,
    unsaved: !fresh,
  })
  track("profile_opened")
  if (!fresh) void sync()
  return null
}

/** Leaves nothing behind on this device. The saved copy stays on the server. */
export async function signOut(): Promise<string | null> {
  await sync()
  if (loadProfile()?.unsaved) return "Your latest progress isn't saved yet, so nothing was removed. Check your connection and try again."
  setProfile(null)
  clearProgress()
  return null
}

/** Removes the copy on the server. This browser keeps its own. */
export async function deleteProfile(): Promise<string | null> {
  const profile = loadProfile()
  if (!profile) return null
  const r = await post("/delete", { code: profile.code })
  if (r.status !== 200) return problem(r)
  setProfile(null)
  return null
}

/** Did anything that is saved on the server change since `sent`? */
const changed = (sent: Progress) => JSON.stringify(toSend(loadProgress())) !== JSON.stringify(toSend(sent))

let running: Promise<void> | null = null

/** Sends what is new here, or fetches what is new elsewhere. One at a time. */
export function sync(): Promise<void> {
  running ??= syncOnce().finally(() => (running = null))
  return running
}

async function syncOnce() {
  // Another device may save in between, so a few tries. Anything left waits for the next change or visit.
  for (let tries = 0; tries < 3; tries++) {
    const profile = loadProfile()
    if (!profile) return
    const sent = loadProgress()
    const r = profile.unsaved
      ? await post("/save", { code: profile.code, version: profile.version, nickname: profile.nickname, progress: toSend(sent) })
      : await post("/load", { code: profile.code })

    // Signed out, or opened another profile, while we waited.
    if (loadProfile()?.code !== profile.code) return
    if (r.data.gone === true) return setProfile(null) // deleted on another device; this browser keeps its progress
    const version = r.data.version
    if (typeof version !== "number" || (r.status !== 200 && r.status !== 409)) return

    if (r.status === 200 && profile.unsaved) {
      const more = changed(sent)
      setProfile({ ...profile, version, unsaved: more })
      if (!more) return
      continue
    }
    // Something came back from the server. Keep whatever was done here as well.
    const here = loadProgress()
    const theirs = withDefaults(r.data.progress)
    const merge = profile.unsaved || changed(sent)
    if (!merge && version === profile.version) return
    applyProgress(merge ? mergeProgress(here, theirs) : { ...theirs, night: here.night })
    setProfile({ ...profile, nickname: r.data.nickname as string, version, unsaved: merge })
    if (!merge) return
  }
}

/** Keeps the saved copy up to date while the site is open. Returns how to stop. */
export function startSync(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let checked = 0

  const stopListening = subscribe(() => {
    const profile = loadProfile()
    if (!profile || applying) return
    if (!profile.unsaved) setProfile({ ...profile, unsaved: true })
    clearTimeout(timer)
    timer = setTimeout(() => void sync(), SAVE_AFTER_MS)
  })
  function onVisibility() {
    const profile = loadProfile()
    if (!profile) return
    if (document.visibilityState === "hidden") {
      if (profile.unsaved) void sync()
    } else if (profile.unsaved || Date.now() - checked > CHECK_EVERY_MS) {
      checked = Date.now()
      void sync()
    }
  }
  onVisibility()
  document.addEventListener("visibilitychange", onVisibility)
  window.addEventListener("online", onVisibility)
  return () => {
    stopListening()
    clearTimeout(timer)
    document.removeEventListener("visibilitychange", onVisibility)
    window.removeEventListener("online", onVisibility)
  }
}
