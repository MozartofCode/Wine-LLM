import { Nav } from "@/components/nav"
import { pageMeta } from "@/lib/site"
import { NightContent } from "./night-content"

export const metadata = pageMeta({
  title: "Host a blind wine tasting | Pour Decisions",
  description: "A blind tasting for friends on one phone: pick a theme and a budget, get a shopping list, hide the bottles, guess and see who wins.",
  path: "/night",
})

export default function NightPage() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <NightContent />
      </main>
    </>
  )
}
