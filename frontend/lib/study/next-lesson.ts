import type { CourseStep } from "@/lib/study/course"
import { PATH } from "@/lib/study/path"

const STEPS = PATH.flatMap((s) => s.steps)

/** The first unfinished step after the latest stamp, or the first gap before it. */
export function nextLesson(stamps: string[]): CourseStep | null {
  const done = new Set(stamps)
  const latest = stamps.filter((s) => STEPS.some((c) => c.stampId === s)).at(-1)
  const from = STEPS.findIndex((c) => c.stampId === latest) + 1
  return [...STEPS.slice(from), ...STEPS.slice(0, from)].find((c) => !done.has(c.stampId)) ?? null
}
