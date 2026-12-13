"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

const LINKS = [
  { title: "Learn", items: [["/learn/taste", "Tasting"], ["/learn/grapes", "Grapes"], ["/learn/regions", "Regions"], ["/learn/places", "Places"], ["/learn/glossary", "Glossary"]] },
  { title: "Practice", items: [["/practice/review", "Review cards"], ["/practice/notes", "Read a tasting note"], ["/play/blind", "Daily blind guess"], ["/today", "Today in wine"]] },
  { title: "Explore", items: [["/explore", "Search wines"], ["/compare", "Compare"], ["/pair", "Food pairing"], ["/quiz", "Taste quiz"], ["/near", "Wine near me"]] },
]

export function SiteFooter() {
  const pathname = usePathname()
  // The chat page is a full-height app shell; a footer would sit off-screen.
  if (pathname === "/chat") return null

  return (
    <footer className="mt-16 bg-bottle-900 pb-20 text-bottle-100 md:pb-0 print:hidden">
      <div className="container mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <p className="font-display text-lg text-white">Pour Decisions</p>
          <p className="mt-2 text-sm leading-6">
            No account needed. Your progress stays in this browser. For people of legal drinking age; please drink responsibly and never
            drink and drive.
          </p>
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
      <p className="container mx-auto max-w-6xl border-t border-white/15 px-4 py-5 text-xs leading-5">
        Wine reviews, scores and prices come from a public dataset collected from WineEnthusiast in 2017. Prices and availability will have
        changed.
      </p>
    </footer>
  )
}
