import Link from "next/link"
import { MapPin, MessageCircle, Wine } from "lucide-react"
import type { PlaceType } from "@/content/learn/types"
import { NEAR_ME } from "@/lib/features"

export function LessonActions({ ask, findNear, taste }: { ask: string; findNear?: { type: PlaceType; label: string }; taste?: { grape?: string; label: string } }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {taste && (
        <Link
          href={taste.grape ? `/taste?grape=${taste.grape}` : "/taste"}
          className="group flex items-center gap-3 rounded-2xl border border-ink/10 bg-white p-4 transition-colors hover:border-ink/40"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <Wine className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm text-ink/65">With a glass in hand</span>
            <span className="font-semibold text-ink group-hover:text-rose-700">{taste.label}</span>
          </span>
        </Link>
      )}
      {NEAR_ME && findNear && (
        <Link
          href={`/near?type=${findNear.type}`}
          className="group flex items-center gap-3 rounded-2xl border border-ink/10 bg-white p-4 transition-colors hover:border-ink/40"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <MapPin className="h-5 w-5" />
          </span>
          <span>
            <span className="block text-sm text-ink/65">Find it</span>
            <span className="font-semibold text-ink group-hover:text-rose-700">{findNear.label}</span>
          </span>
        </Link>
      )}
      <Link
        href={`/chat?prompt=${encodeURIComponent(ask)}`}
        className="group flex items-center gap-3 rounded-2xl border border-ink/10 bg-white p-4 transition-colors hover:border-ink/40"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-800">
          <MessageCircle className="h-5 w-5" />
        </span>
        <span>
          <span className="block text-sm text-ink/65">Ask the wine guide</span>
          <span className="font-semibold text-ink group-hover:text-rose-700">Get a recommendation about this</span>
        </span>
      </Link>
    </div>
  )
}
