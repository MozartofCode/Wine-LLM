"use client"

import { BRAND } from "@/lib/brand"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Compass, Dices, GraduationCap, Grape, Wine, type LucideIcon } from "lucide-react"
import { Glass } from "@/components/glass"
import { LevelChip, StreakChip } from "@/components/level-chip"

interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  /** Other sections that live under this one. */
  also?: string[]
}

const NAV: NavItem[] = [
  { href: "/", label: "Today", icon: Grape },
  { href: "/learn", label: "Lessons", icon: GraduationCap },
  { href: "/play", label: "Play", icon: Dices, also: ["/practice", "/today", "/night"] },
  { href: "/explore", label: "Explore", icon: Compass, also: ["/chat", "/wine", "/compare", "/map", "/pair", "/quiz", "/near"] },
  { href: "/cellar", label: "My Cellar", icon: Wine, also: ["/taste"] },
]

function isActive(pathname: string, item: NavItem) {
  return [item.href, ...(item.also ?? [])].some((p) => pathname === p || (p !== "/" && pathname.startsWith(`${p}/`)))
}

export function Nav() {
  const pathname = usePathname()

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-ink/10 bg-white print:hidden">
        <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link href="/" className="flex shrink-0 items-center gap-2.5 font-display text-lg text-ink">
            <Glass color="#7A1836" className="h-7 w-7" />
            {BRAND}
          </Link>
          <nav className="hidden h-full items-stretch gap-7 md:ml-auto md:flex" aria-label="Main">
            {NAV.map((item) => {
              const active = isActive(pathname, item)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center border-b-2 pt-0.5 text-[15px] font-medium ${
                    active ? "border-rose-700 text-ink" : "border-transparent text-ink/65 hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
          <div className="flex items-center gap-2">
            <StreakChip />
            <LevelChip />
          </div>
        </div>
      </header>

      {/* Phones: the five sections stay within thumb's reach. */}
      <nav
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-ink/10 bg-white pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
        aria-label="Main"
      >
        {NAV.map((item) => {
          const active = isActive(pathname, item)
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium ${active ? "text-rose-700" : "text-ink/60"}`}
            >
              <item.icon className="h-5 w-5" aria-hidden />
              {item.label}
            </Link>
          )
        })}
      </nav>
    </>
  )
}
