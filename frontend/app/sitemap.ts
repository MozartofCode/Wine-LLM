import type { MetadataRoute } from "next"
import { LESSONS } from "@/content/learn"
import { NEAR_ME } from "@/lib/features"
import { PLACE_PAGES, TERM_PAGES, lessonHref } from "@/lib/learn/library"
import { absolute } from "@/lib/site"

const ROUTES = [
  "",
  "/about",
  "/terms",
  "/privacy",
  "/credits",
  "/today",
  "/journey",
  "/play",
  "/taste",
  "/night",
  "/practice/review",
  "/practice/notes",
  "/play/blind",
  "/play/higher-lower",
  "/play/grape-match",
  "/play/map-drop",
  "/chat",
  "/explore",
  "/quiz",
  "/pair",
  "/compare",
  "/map",
  "/learn/taste",
  "/learn/grapes",
  "/learn/regions",
  "/learn/winemaking",
  "/learn/history",
  "/learn/glossary",
  "/learn/places",
  ...(NEAR_ME ? ["/near", "/near/communities"] : []),
  ...LESSONS.map(lessonHref),
  ...TERM_PAGES.map((t) => `/learn/glossary/${t.slug}`),
  ...PLACE_PAGES.map((p) => `/learn/places/${p.slug}`),
]

export default function sitemap(): MetadataRoute.Sitemap {
  const daily = new Set(["", "/today", "/play/blind"])
  return ROUTES.map((path) => ({
    url: absolute(path),
    changeFrequency: daily.has(path) ? "daily" : "weekly",
    priority: path === "" ? 1 : 0.7,
  }))
}
