import Link from "next/link"
import { ContactLink, InfoPage, Section } from "@/components/info-page"
import { BRAND, LEGAL_UPDATED, OPERATOR } from "@/lib/brand"
import { textLink } from "@/lib/button-styles"
import { pageMeta } from "@/lib/site"

export const metadata = pageMeta({
  title: "Terms of use",
  description: "The rules for using this free, educational website about wine, in plain language.",
  path: "/terms",
})

export default function TermsPage() {
  return (
    <InfoPage
      title="Terms of use"
      updated={LEGAL_UPDATED}
      intro={
        <p>
          These terms are between you and {OPERATOR}, who runs {BRAND} (&quot;we&quot;). By using the site you agree to them. If you don&apos;t
          agree, please don&apos;t use it.
        </p>
      }
    >
      <Section title="1. Education and information only">
        <p>
          {BRAND} teaches about wine. Nothing on it is professional, medical, health, legal or financial advice, and nothing on it is an
          invitation to buy or drink alcohol.
        </p>
      </Section>
      <Section title="2. Free, with nothing for sale">
        <p>
          The site is free. No money is exchanged through it, in any form. We don&apos;t sell, offer, deliver, broker or advertise alcohol or any
          other product, and we earn nothing from links or recommendations.
        </p>
        <p>
          Prices shown next to wines come from old reviews. They are information, not offers. If you buy something from anyone else, that is
          between you and them.
        </p>
      </Section>
      <Section title="3. Who can use it">
        <p>
          Anyone may use the site to learn. The tasting guide, Tasting Night and wine suggestions are meant only for people old enough to drink alcohol
          legally where they are: 21 in the United States, and at least 18 anywhere else. Nothing here allows or encourages underage drinking.
          Don&apos;t use the site where material about alcohol isn&apos;t allowed.
        </p>
        <p>You need to be 13 or older, or the age your country asks for, to save a profile.</p>
      </Section>
      <Section title="4. Drink responsibly, or not at all">
        <p>
          Alcohol can harm your health and is addictive. Don&apos;t drink if you are pregnant, taking medicine that doesn&apos;t mix with it, or
          about to drive or do anything that needs care. Ask a doctor if you are unsure.
        </p>
        <p>
          The tasting guide and Tasting Night are optional. You choose whether to drink, how much, and with whom. If you host people, you are
          responsible for checking their age, for allergies, and for everyone getting home safely.
        </p>
      </Section>
      <Section title="5. Answers written by AI">
        <p>
          The wine guide is a computer program, not a person or a sommelier. Its answers are generated automatically, can be wrong or out of date,
          and aren&apos;t our opinion. Check anything that matters, especially about allergies, health or law.
        </p>
      </Section>
      <Section title="6. Wine details can be wrong or old">
        <p>
          Reviews, scores and prices come from a public dataset collected in 2017. They are the views of the critics who wrote them. Wines change,
          and a wine shown here may no longer exist. The site doesn&apos;t list allergens.
        </p>
      </Section>
      <Section title="7. Using the site fairly">
        <p>Please don&apos;t:</p>
        <ul>
          <li>break into the site, overload it, or get around its limits;</li>
          <li>copy its data in bulk with automated tools;</li>
          <li>use the wine guide for anything harmful, illegal or unrelated to wine;</li>
          <li>send other people&apos;s personal details through it.</li>
        </ul>
        <p>We may limit or block anyone who does.</p>
      </Section>
      <Section title="8. Who owns what">
        <p>
          The lessons and design belong to the people who made this site. Reviews, maps, names and trademarks belong to their owners, and mentioning them doesn&apos;t
          mean they endorse the site. Details are in the{" "}
          <Link href="/credits" className={textLink}>
            sources and credits
          </Link>
          .
        </p>
        <p>
          If you own something shown here and want it corrected or removed, write to us through <ContactLink />. Say what it is, where it appears,
          and how to reach you. We will look at it promptly and take it down when you have the right to ask.
        </p>
      </Section>
      <Section title="9. Your notes are yours">
        <p>
          What you do here is kept in your browser. If you save a profile, we also keep a copy that your save code opens. You are responsible for
          keeping the code safe and private: anyone who has it can open, change or delete your profile, and we can&apos;t recover it for you. We may
          remove profiles that nobody has opened for two years, or that are used to abuse the site. Keep a backup if your notes matter to you.
        </p>
      </Section>
      <Section title="10. Other websites">
        <p>Some links lead to sites we don&apos;t control. We aren&apos;t responsible for what they say or sell.</p>
      </Section>
      <Section title="11. No guarantees">
        <p>
          The site is provided free of charge, &quot;as is&quot; and &quot;as available&quot;. As far as the law allows, we make no promises of any
          kind, stated or implied, including that it is accurate, always available, or fit for a particular purpose.
        </p>
      </Section>
      <Section title="12. Limits on responsibility">
        <p>
          As far as the law allows, we are not liable for any loss or harm that comes from using the site, relying on it, or not being able to use
          it. That includes indirect losses, lost data, and anything that follows from buying or drinking alcohol.
        </p>
        <p>
          Nothing here removes rights or responsibilities that the law doesn&apos;t allow to be removed, such as your rights as a consumer or
          liability for deliberate harm.
        </p>
      </Section>
      <Section title="13. Changes">
        <p>
          We may change or close the site at any time. If we change these terms, the date at the top changes too, and the new version applies from
          then on. If one part of the terms turns out not to be valid, the rest still applies.
        </p>
      </Section>
      <Section title="14. Contact">
        <p>
          Reach us through <ContactLink />.
        </p>
      </Section>
    </InfoPage>
  )
}
