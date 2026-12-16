import { Suspense } from "react"
import { Nav } from "@/components/nav"
import { CellarContent } from "./cellar-content"

export const metadata = {
  title: "My Cellar",
  description: "Wines to try, your tasting journal, what you like, and how far you've come. Kept in your browser, with no email or password.",
  robots: { index: false },
}

export default function CellarPage() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <h1 className="text-4xl text-ink">My Cellar</h1>
        <Suspense>
          <CellarContent />
        </Suspense>
      </main>
    </>
  )
}
