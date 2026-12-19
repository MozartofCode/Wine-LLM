import { HomeCard } from "@/components/flight/home-card"
import { Nav } from "@/components/nav"

export default function Home() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-md px-4 pb-8 pt-7 sm:pt-12">
        <h1 className="text-center text-[2rem] leading-[1.1] text-ink sm:text-[2.4rem]">Learn wine, a few minutes a day</h1>
        <p className="mb-6 mt-3 text-center text-ink/70">A short lesson, five cards and a quick game. Free.</p>
        <HomeCard />
      </main>
    </>
  )
}
