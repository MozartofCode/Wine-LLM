import Link from "next/link"
import { Nav } from "@/components/nav"

export default function NotFound() {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-xl px-4 py-20">
        <h1 className="text-4xl text-ink">There&apos;s nothing at this address</h1>
        <p className="mt-3 text-lg leading-8 text-ink/75">
          Try <Link href="/explore" className="font-semibold text-rose-700 underline underline-offset-4">searching the wines</Link> or go back to{" "}
          <Link href="/journey" className="font-semibold text-rose-700 underline underline-offset-4">the course</Link>.
        </p>
      </main>
    </>
  )
}
