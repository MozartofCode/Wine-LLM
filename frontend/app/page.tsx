import Link from "next/link"
import { Today } from "@/components/flight/today"
import { Nav } from "@/components/nav"
import { textLink } from "@/lib/button-styles"

export default function Home() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-md px-4 pb-10 pt-10 sm:pt-16">
        <h1 className="text-center text-[2.1rem] leading-[1.1] text-ink sm:text-[2.6rem]">Learn wine, a few minutes a day</h1>
        <div className="mt-8">
          <Today />
        </div>
        <p className="mt-6 text-center">
          <Link href="/learn" className={textLink}>
            See all lessons
          </Link>
        </p>
      </main>
    </>
  )
}
