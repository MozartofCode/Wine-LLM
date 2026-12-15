import Link from "next/link"
import { Nav } from "@/components/nav"
import { NotePractice } from "@/components/study/note-practice"

export const metadata = {
  title: "Read a tasting note",
  description: "Practise on lines from real critics' tasting notes with the grape hidden: judge the structure, then tell similar grapes apart.",
}

export default function NotesPage() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-2xl px-4 py-8 sm:py-12">
        <div className="mb-2 flex items-baseline justify-between gap-4">
          <h1 className="text-3xl text-ink">Read a tasting note</h1>
          <Link href="/play" className="shrink-0 text-sm font-medium text-ink/70 hover:text-ink">
            Stop for now
          </Link>
        </div>
        <p className="mb-6 leading-7 text-ink/70">
          Lines from real critics&apos; notes, grape hidden. It trains the reasoning you&apos;d use in a blind tasting; only a glass can train your nose.
        </p>
        <NotePractice />
      </main>
    </>
  )
}
