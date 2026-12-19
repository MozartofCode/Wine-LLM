import Link from "next/link"
import { Nav } from "@/components/nav"

export function GameShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <Nav />
      <main className="container mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-4xl text-ink">{title}</h1>
        <p className="mt-1 text-ink/70">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <p className="mt-10">
          <Link href="/journey" className="font-medium text-rose-700 underline underline-offset-4 hover:text-rose-900">
            Back to your journey
          </Link>
        </p>
      </main>
    </div>
  )
}

export function ScoreBar({ score, best, label = "Score" }: { score: number; best: number | null; label?: string }) {
  return (
    <div className="flex items-center gap-4 text-sm text-rose-900">
      <span>
        {label}: <span className="font-bold">{score}</span>
      </span>
      <span className="text-rose-600/80">Best: {best ?? "–"}</span>
    </div>
  )
}
