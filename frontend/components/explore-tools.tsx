"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { NEAR_ME } from "@/lib/features"

const TOOLS = [
  ["/explore", "Search"],
  ["/chat", "Ask the guide"],
  ["/map", "World map"],
  ["/pair", "Food pairing"],
  ["/quiz", "Taste quiz"],
  ["/compare", "Compare"],
  ...(NEAR_ME ? [["/near", "Near me"]] : []),
]

/** One set of tools for finding a wine, shown on each of their pages. */
export function ExploreTools() {
  const pathname = usePathname()
  return (
    <nav aria-label="Ways to find a wine" className="border-b border-ink/10 bg-white print:hidden">
      <ul className="container mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3">
        {TOOLS.map(([href, label]) => {
          const active = pathname === href
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-full px-4 py-2 text-sm font-semibold ${active ? "bg-bottle-800 text-white" : "text-ink/75 hover:bg-bottle-100 hover:text-ink"}`}
              >
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
