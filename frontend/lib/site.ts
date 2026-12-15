import { BRAND } from "@/lib/brand"
import type { Metadata } from "next"

// next.config.mjs stops a production build that has no public address here, so
// the fallback is only ever used in development and tests.
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "")

export const absolute = (path: string) => `${SITE}${path}`

const MAX_DESCRIPTION = 160

/** Joins whole sentences until the search-result length is used up. Never cuts one in half. */
export function describe(...sentences: string[]): string {
  return sentences.reduce((all, s) => (all && `${all} ${s}`.length > MAX_DESCRIPTION ? all : `${all} ${s}`.trim()), "")
}

export function pageMeta({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return { title, description, alternates: { canonical: path }, openGraph: { title, description, url: path, siteName: BRAND } }
}

type Crumb = [name: string, path: string]

export function breadcrumbs(crumbs: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: absolute(path) })),
  }
}
