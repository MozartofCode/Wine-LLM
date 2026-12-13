import { Nav } from "@/components/nav"
import { PassportContent } from "./passport-content"

export const metadata = {
  title: "Your Wine Passport | Pour Decisions",
  description: "Your lesson stamps, streaks, game scores and the wines you've tried. Saved in your browser, no account needed.",
  robots: { index: false },
}

export default function PassportPage() {
  return (
    <div className="min-h-screen">
      <Nav />
      <main className="container mx-auto max-w-4xl px-4 py-10">
        <p className="text-sm font-semibold text-rose-600">Your wine passport</p>
        <h1 className="mt-1 text-4xl text-ink">Everything you’ve learned and tasted</h1>
        <p className="mt-1 text-ink/70">Saved only in this browser. Nobody else can see it.</p>
        <PassportContent />
      </main>
    </div>
  )
}
