import { COURSE, type CourseStep } from "@/lib/study/course"

export interface Stage {
  title: string
  goal: string
  steps: CourseStep[]
}

const ORDER: { title: string; goal: string; lessons: string[] }[] = [
  {
    title: "First glass",
    goal: "Taste with a routine and say what you feel.",
    lessons: ["taste/how-to-taste", "taste/structure", "taste/aromas"],
  },
  {
    title: "Buy with confidence",
    goal: "Read a label, order in a restaurant, serve it right.",
    lessons: ["taste/reading-labels", "taste/ordering", "taste/serving", "taste/pairing", "taste/storing"],
  },
  {
    title: "Six grapes to start with",
    goal: "Know what to expect from the names you see most.",
    lessons: ["grapes/cabernet-sauvignon", "grapes/merlot", "grapes/pinot-noir", "grapes/chardonnay", "grapes/sauvignon-blanc", "grapes/riesling"],
  },
  {
    title: "See the world",
    goal: "Connect a place to a taste.",
    lessons: ["regions/france", "regions/italy", "regions/spain", "regions/usa", "regions/south-america", "regions/australia-nz", "regions/germany-austria", "regions/portugal"],
  },
  {
    title: "Go deeper on grapes",
    goal: "Tell similar wines apart.",
    lessons: ["grapes/syrah", "grapes/grenache", "grapes/tempranillo", "grapes/sangiovese", "grapes/nebbiolo", "grapes/malbec", "grapes/zinfandel", "grapes/pinot-gris", "grapes/chenin-blanc"],
  },
  {
    title: "Behind the bottle",
    goal: "How wine is made, and 8,000 years of how it got here.",
    lessons: ["winemaking/vine-to-bottle", "winemaking/simulator", "history/timeline"],
  },
]

const steps = new Map(COURSE.map((c) => [c.stampId, c]))

/** The whole course as one path, from a first glass to the cellar. */
export const PATH: Stage[] = ORDER.map((s) => ({ title: s.title, goal: s.goal, steps: s.lessons.map((l) => steps.get(`lesson:${l}`)!) }))
