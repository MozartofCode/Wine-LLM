"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { BRAND } from "@/lib/brand"
import { NEAR_ME } from "@/lib/features"

const LINKS = [
  { title: "Learn", items: [["/learn/taste", "Tasting"], ["/learn/grapes", "Grapes"], ["/learn/regions", "Regions"], ["/learn/places", "Places"], ["/learn/glossary", "Glossary"]] },
  { title: "Play and taste", items: [["/play/blind", "Guess the Grape"], ["/practice/review", "Review cards"], ["/today", "Today in wine"], ["/taste", "Tasting guide"], ["/night", "Tasting Night"]] },
  { title: "Explore", items: [["/explore", "Search wines"], ["/compare", "Compare"], ["/pair", "Food pairing"], ["/quiz", "Taste quiz"], ...(NEAR_ME ? [["/near", "Wine near me"]] : [])] },
]

const LEGAL = [["/about", "About"], ["/terms", "Terms of use"], ["/privacy", "Privacy"], ["/credits", "Sources and credits"]]

export function SiteFooter() {
  const pathname = usePathname()
  // The chat page is a full-height app shell; a footer would sit off-screen.
  if (pathname === "/chat") return null

  return (
    <footer className="mt-16 bg-bottle-900 pb-20 text-bottle-100 md:pb-0 print:hidden">
      <div className="container mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <p className="font-display text-lg text-white">{BRAND}</p>
          <p className="mt-2 text-sm leading-6">
            A free website for learning about wine. Nothing is sold here, and no money changes hands. Tasting is only for
            people of legal drinking age. Never drink and drive.
          </p>
          <Link href="/cellar#saved-profile" className="mt-3 inline-block text-sm text-white underline underline-offset-4">
            Open my saved progress
          </Link>
          {process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN && (
            <p className="mt-2 text-sm leading-6">
              We count visits and which features get used, without cookies. What you type is never part of it.
            </p>
          )}
        </div>
        {LINKS.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <p className="text-sm font-semibold text-white">{group.title}</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {group.items.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-white hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <nav aria-label="About this site" className="container mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 border-t border-white/15 px-4 pt-5 text-sm">
        {LEGAL.map(([href, label]) => (
          <Link key={href} href={href} className="hover:text-white hover:underline">
            {label}
          </Link>
        ))}
      </nav>
      <p className="container mx-auto max-w-6xl px-4 py-5 text-xs leading-5">
        Wine reviews, scores and prices come from a public dataset collected from WineEnthusiast in 2017. Prices and availability will have
        changed. Not connected with WineEnthusiast.
      </p>
    </footer>
  )
}
