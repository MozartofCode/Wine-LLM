import Link from "next/link"
import { Glass, grapeColor } from "@/components/glass"
import type { Grape } from "@/content/learn/grapes"
import { shortName, type Passage } from "@/lib/learn/library"

const textLink = "font-medium text-rose-700 underline decoration-rose-300 underline-offset-4 hover:text-rose-900"

export function Breadcrumb({ items }: { items: [name: string, href: string][] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm font-medium text-rose-600">
      {items.map(([name, href], i) => (
        <span key={href}>
          {i > 0 && " / "}
          <Link href={href} className="hover:text-rose-800">
            {name}
          </Link>
        </span>
      ))}
    </nav>
  )
}

/** Sentences from the course, each with the lesson it comes from. */
export function Passages({ title, passages }: { title: string; passages: Passage[] }) {
  if (passages.length === 0) return null
  return (
    <section className="max-w-prose">
      <h2 className="text-2xl text-ink">{title}</h2>
      <ul className="mt-2 divide-y divide-ink/10">
        {passages.slice(0, 3).map((p) => (
          <li key={p.text} className="py-5">
            <p className="text-[17px] leading-8 text-gray-700">{p.text}</p>
            <p className="mt-1.5 text-sm text-ink/70">
              {p.href ? (
                <Link href={p.href} className={textLink}>
                  {p.source}
                </Link>
              ) : (
                p.source
              )}
            </p>
          </li>
        ))}
      </ul>
      {passages.length > 3 && (
        <details className="border-t border-ink/10 pt-4">
          <summary className="cursor-pointer font-medium text-rose-700">Show {passages.length - 3} more</summary>
          <ul className="divide-y divide-ink/10">
            {passages.slice(3).map((p) => (
              <li key={p.text} className="py-5">
                <p className="text-[17px] leading-8 text-gray-700">{p.text}</p>
                <p className="mt-1.5 text-sm text-ink/70">{p.href ? <Link href={p.href} className={textLink}>{p.source}</Link> : p.source}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

export function GrapeList({ title, grapes }: { title: string; grapes: Grape[] }) {
  if (grapes.length === 0) return null
  return (
    <section>
      <h2 className="text-2xl text-ink">{title}</h2>
      <ul className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {grapes.map((g) => (
          <li key={g.slug} className="flex gap-3">
            <Glass color={grapeColor(g.slug)} className="h-10 w-10" />
            <div>
              <Link href={`/learn/grapes/${g.slug}`} className={textLink}>
                {shortName(g.name)}
              </Link>
              <p className="mt-1 text-sm leading-6 text-gray-700">{g.intro}</p>
              <p className="mt-1 text-sm leading-6 text-gray-700">Good with {g.food.charAt(0).toLowerCase() + g.food.slice(1)}.</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** "Places: Barolo, Chianti" style rows of links. Empty rows are left out. */
export function LinkRows({ rows }: { rows: { label: string; links: { name: string; href: string }[] }[] }) {
  const filled = rows.filter((r) => r.links.length > 0)
  if (filled.length === 0) return null
  return (
    <dl className="space-y-3">
      {filled.map((r) => (
        <div key={r.label} className="gap-4 sm:grid sm:grid-cols-[8rem_1fr]">
          <dt className="py-1 text-sm font-semibold text-ink">{r.label}</dt>
          <dd className="flex flex-wrap gap-x-4">
            {r.links.map((l) => (
              <Link key={l.href} href={l.href} className={`${textLink} py-1`}>
                {l.name}
              </Link>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  )
}
