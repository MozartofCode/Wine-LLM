import Link from "next/link"
import { Journey } from "@/components/flight/journey"
import { Today } from "@/components/flight/today"
import { Nav } from "@/components/nav"
import { textLink } from "@/lib/button-styles"

export default function Home() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-md px-4 pb-10 pt-8 sm:pt-12">
        <h1 className="text-center text-[2rem] leading-[1.1] text-ink sm:text-[2.4rem]">Learn wine, a few minutes a day</h1>
        <div className="mb-5 mt-6">
          <Today />
        </div>
        <Journey />
        <p className="mt-8 flex justify-center gap-6">
          <Link href="/learn/glossary" className={textLink}>
            Glossary
          </Link>
          <Link href="/learn/places" className={textLink}>
            Places
          </Link>
        </p>
      </main>
    </>
  )
}
