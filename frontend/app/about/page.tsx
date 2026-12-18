import Link from "next/link"
import { ContactLink, InfoPage, Section } from "@/components/info-page"
import { BRAND, OPERATOR } from "@/lib/brand"
import { textLink } from "@/lib/button-styles"
import { pageMeta } from "@/lib/site"

export const metadata = pageMeta({
  title: "About",
  description: "A free website for learning about wine. Nothing is sold here, there are no ads, and no email or password is needed.",
  path: "/about",
})

export default function AboutPage() {
  return (
    <InfoPage
      title="About"
      intro={
        <p>
          {BRAND} is a free website for learning about wine: where it comes from, how it is made, why it tastes the way it does, and how to describe
          it. The heart of it is a daily flight: one short lesson, five review cards and a quick game. It exists to teach and inform, and for
          nothing else.
        </p>
      }
    >
      <Section title="No money changes hands here">
        <ul>
          <li>Every page and feature is free. There is no paid version, no trial and nothing to unlock.</li>
          <li>We don&apos;t sell, ship, deliver or broker wine or anything else, and we take no orders or payments.</li>
          <li>There are no ads, and no winery, shop or brand pays to appear.</li>
          <li>Links to other websites earn us nothing.</li>
        </ul>
      </Section>
      <Section title="Who makes it">
        <p>
          {OPERATOR} runs it as a personal, non-commercial project. It isn&apos;t a school, and finishing a lesson here isn&apos;t a professional
          qualification. The site has no connection to any winery, wine critic or magazine it mentions.
        </p>
      </Section>
      <Section title="How far to trust it">
        <p>
          The lessons are written to be clear for beginners. They have not yet been reviewed by a wine professional, so please check anything
          important somewhere else. The wine reviews date from 2017 or earlier. Answers from the wine guide are written by AI and can be wrong.
        </p>
        <p>
          Found a mistake? Tell us through <ContactLink />, and we will fix it.
        </p>
      </Section>
      <Section title="Wine is alcohol">
        <p>
          You can learn everything here without drinking, at any age. The tasting guide and Tasting Night are only for people of legal drinking age. If you do drink, go slowly, eat something, and never drive afterwards.
          Nobody should drink while pregnant. Alcohol is harmful to health, and a love of wine doesn&apos;t change that.
        </p>
        <p>
          Worried about your own drinking, or someone else&apos;s? In the US, the SAMHSA National Helpline is free, confidential and open day and
          night: <a href="tel:+18006624357" className={textLink}>1-800-662-4357</a>. Elsewhere, a doctor can point you to local help.
        </p>
      </Section>
      <Section title="The small print">
        <p>
          Read the{" "}
          <Link href="/terms" className={textLink}>
            terms of use
          </Link>
          , the{" "}
          <Link href="/privacy" className={textLink}>
            privacy notice
          </Link>{" "}
          and the{" "}
          <Link href="/credits" className={textLink}>
            sources and credits
          </Link>
          .
        </p>
      </Section>
    </InfoPage>
  )
}
