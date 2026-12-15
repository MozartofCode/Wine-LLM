import { ContactLink, InfoPage, Section } from "@/components/info-page"
import { BRAND, LEGAL_UPDATED, OPERATOR } from "@/lib/brand"
import { NEAR_ME } from "@/lib/features"
import { pageMeta } from "@/lib/site"

export const metadata = pageMeta({
  title: "Privacy",
  description: "No account, no cookies, no ads. What stays in your browser, what is sent, and who handles it.",
  path: "/privacy",
})

const STATISTICS = Boolean(process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN)

// Keep this true. If a feature starts storing or sending something new, it belongs here first.
export default function PrivacyPage() {
  return (
    <InfoPage
      title="Privacy"
      updated={LEGAL_UPDATED}
      intro={
        <p>
          The short version: no account, no cookies, no ads, and we never sell or share your details for marketing. What you save stays in your own
          browser.
        </p>
      }
    >
      <Section title="Who is responsible">
        <p>
          {OPERATOR} runs {BRAND} as a personal, non-commercial project. Write through <ContactLink /> with any question about your privacy.
        </p>
      </Section>
      <Section title="What stays in your browser">
        <p>These are stored on your device only, in your browser&apos;s local storage. We never receive them:</p>
        <ul>
          <li>that you confirmed you are of legal drinking age;</li>
          <li>your lessons, scores, review cards, points and the days you were active;</li>
          <li>the wines you saved and your tasting journal;</li>
          <li>the names and guesses in a Tasting Night.</li>
        </ul>
        <p>
          A name you type on a course keepsake isn&apos;t stored at all. Clearing this site&apos;s data in your browser deletes everything. A
          transfer link from My Cellar contains your whole cellar, so anyone you give it to can read it.
        </p>
      </Section>
      <Section title="What is sent, and why">
        <ul>
          <li>
            <strong>Questions to the wine guide.</strong> Your question and the last few messages go to our server and then to Groq, a company in the
            US that runs the AI model writing the answer. They may also go to OpenAI, in the US, which helps find matching wines. If you press
            &quot;Something that fits my taste&quot;, a summary of your taste becomes the question. We don&apos;t keep conversations. Please don&apos;t
            type personal details.
          </li>
          <li>
            <strong>Wine searches and the winemaking game.</strong> Our server needs your search words or choices to find wines. Search results may be
            remembered for up to a day so that the next search is faster. They aren&apos;t linked to you.
          </li>
          <li>
            <strong>Your internet (IP) address.</strong> Every website receives it. We hold it in memory for up to a day to limit overuse, and don&apos;t
            write it to our own records.
          </li>
          {STATISTICS && (
            <li>
              <strong>Visit statistics.</strong> Plausible, a company in the EU, counts page views and which features are used, without cookies and
              without identifying anyone. It receives the page, the type of device, the country and the site you came from. What you type is never
              included. To count returning learners, your browser tells it only that someone came back, never who.
            </li>
          )}
          {NEAR_ME && (
            <li>
              <strong>Places near you.</strong> If you search for wine places, the location or address you choose goes to our server and to
              OpenStreetMap services, and map pictures load from a map provider. If you suggest a community, we store what you enter. Your email
              address is optional, is never shown, and is deleted after the suggestion is reviewed. Cloudflare checks that the sender is human.
            </li>
          )}
        </ul>
      </Section>
      <Section title="Companies that run the site">
        <p>
          The website runs on Vercel, our server on Render, and the wine database on Supabase. They handle the traffic for us, may keep short-lived
          technical logs that include IP addresses, and may process data in the US. Each has its own privacy policy.
        </p>
        <p>If you follow a link to another website, its own rules apply.</p>
      </Section>
      <Section title="Our legal grounds">
        <p>
          Where the law asks for one: we handle your questions and searches to give you the answer you asked for, and IP addresses
          {STATISTICS ? " and visit statistics" : ""} because we have a legitimate interest in keeping a free site safe
          {STATISTICS ? " and improving it" : ""}.
        </p>
      </Section>
      <Section title="Your rights">
        <p>
          Depending on where you live, you can ask to see, correct or delete data about you, object to its use, or complain to your data protection
          authority. Because there are no accounts, we usually hold nothing that we could connect to you, but ask and we will check. We don&apos;t
          sell personal information or share it for advertising.
        </p>
      </Section>
      <Section title="Young people">
        <p>
          The site is only for people of legal drinking age, and we don&apos;t knowingly collect anything about children. If you think a child sent
          us something, tell us and we will delete what we can find.
        </p>
      </Section>
      <Section title="Changes">
        <p>If this notice changes, the date at the top changes too. Important changes will also be announced on the site.</p>
      </Section>
    </InfoPage>
  )
}
