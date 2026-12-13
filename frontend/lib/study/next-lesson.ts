import { LESSONS, TRACKS, getTrack, lessonStamp, trackHref, trackStampIds } from "@/content/learn"

export interface CourseStep {
  stampId: string
  title: string
  trackTitle: string
  href: string
  summary: string
  minutes?: number
}

/** Every step of the course in order, including the two tracks with custom pages. */
export const COURSE: CourseStep[] = TRACKS.flatMap((t) =>
  trackStampIds(t.id).map((stampId) => {
    const lesson = LESSONS.find((l) => lessonStamp(l.track, l.slug) === stampId)
    return lesson
      ? { stampId, title: lesson.title, trackTitle: t.title, href: `/learn/${t.id}/${lesson.slug}`, summary: lesson.summary, minutes: lesson.minutes }
      : { stampId, title: t.title, trackTitle: getTrack(t.id)!.title, href: trackHref(t.id), summary: t.tagline }
  }),
)

/** The first unfinished step after the latest stamp, or the first gap before it. */
export function nextLesson(stamps: string[]): CourseStep | null {
  const done = new Set(stamps)
  const latest = stamps.filter((s) => COURSE.some((c) => c.stampId === s)).at(-1)
  const from = COURSE.findIndex((c) => c.stampId === latest) + 1
  return [...COURSE.slice(from), ...COURSE.slice(0, from)].find((c) => !done.has(c.stampId)) ?? null
}
