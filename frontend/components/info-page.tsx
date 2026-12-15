import type { ReactNode } from "react"
import { Nav } from "@/components/nav"
import { CONTACT_EMAIL, CONTACT_URL } from "@/lib/brand"
import { textLink } from "@/lib/button-styles"

/** The plain reading layout shared by About, Terms, Privacy and Credits. */
export function InfoPage({ title, intro, updated, children }: { title: string; intro: ReactNode; updated?: string; children: ReactNode }) {
  return (
    <>
      <Nav />
      <main className="container mx-auto max-w-2xl px-4 py-10 sm:py-14">
        <h1 className="text-4xl text-ink sm:text-5xl">{title}</h1>
        <div className="mt-4 text-lg leading-8 text-ink/80">{intro}</div>
        {updated && <p className="mt-3 text-ink/70">Last updated {updated}</p>}
        <div className="mt-10 space-y-10">{children}</div>
      </main>
    </>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="leading-7 text-ink/85 [&_li]:pl-1 [&_p+p]:mt-3 [&_p+ul]:mt-3 [&_ul+p]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
      <h2 className="mb-3 text-2xl text-ink">{title}</h2>
      {children}
    </section>
  )
}

export function ContactLink() {
  return (
    <a href={CONTACT_URL} className={textLink} {...(CONTACT_EMAIL ? {} : { target: "_blank", rel: "noopener noreferrer" })}>
      {CONTACT_EMAIL ?? "the project's page on GitHub"}
    </a>
  )
}
