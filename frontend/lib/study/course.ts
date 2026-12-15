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
