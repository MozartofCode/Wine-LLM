import { ContactLink, InfoPage, Section } from "@/components/info-page"
import { BRAND, LEGAL_UPDATED, OPERATOR } from "@/lib/brand"
import { NEAR_ME } from "@/lib/features"
import { pageMeta } from "@/lib/site"

export const metadata = pageMeta({
  title: "Privacy",
  description: "No email, no password, no cookies, no ads. What stays in your browser, what is sent, and who handles it.",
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
          The short version: no email, no password, no cookies, no ads, and we never sell or share your details for marketing. Your progress stays in your
          own browser unless you choose to save a copy with us.
        </p>
      }
    >
      <Section title="Who is responsible">
        <p>
          {OPERATOR} runs {BRAND} as a personal, non-commercial project. Write through <ContactLink /> with any question about your privacy.
        </p>
      </Section>
      <Section title="What stays in your browser">
        <p>These are stored on your device, in your browser&apos;s local storage. Unless you save a profile, we never receive them:</p>
        <ul>
          <li>your lessons, scores, review cards, points and the days you were active;</li>
          <li>the wines you saved and your tasting journal;</li>
          <li>your nickname and save code, if you have a profile;</li>
          <li>the names and guesses in a Tasting Night, which are never sent to us, even if you save a profile.</li>
        </ul>
        <p>
          A name you type on a course keepsake isn&apos;t stored at all. Clearing this site&apos;s data in your browser deletes everything kept there. A
          transfer link from My Cellar contains your whole cellar, so anyone you give it to can read it.
        </p>
      </Section>
      <Section title="If you save a profile">
        <p>
          This is optional. We then store your nickname, your lessons, scores and review cards, the days you were active, the wines you saved and your
          tasting journal, including your notes. It lets you carry on from another device, and we use it for nothing else.
        </p>
        <ul>
          <li>We don&apos;t ask for your name, email or a password. Please don&apos;t put them in your nickname or notes.</li>
          <li>We store your save code only in a scrambled form that can&apos;t be turned back, so we can&apos;t tell you what it was.</li>
          <li>You can delete the profile at any time in My Cellar. It is removed from our database right away. Copies in our database provider&apos;s
            backups, if there are any, disappear as those expire.</li>
          <li>A profile that nobody opens for two years is removed.</li>
        </ul>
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
          Where the law asks for one: we handle your questions, searches and saved profile to give you what you asked for, and IP addresses
          {STATISTICS ? " and visit statistics" : ""} because we have a legitimate interest in keeping a free site safe
          {STATISTICS ? " and improving it" : ""}.
        </p>
      </Section>
      <Section title="Your rights">
        <p>
          Depending on where you live, you can ask to see, correct or delete data about you, object to its use, or complain to your data protection
          authority. You can do most of this yourself in My Cellar. We can&apos;t look up a profile without its save code, and otherwise we usually hold nothing
          that we could connect to you, but ask and we will check. We don&apos;t
          sell personal information or share it for advertising.
        </p>
      </Section>
      <Section title="Young people">
        <p>
          Saving a profile is for people aged 13 or older, or the age your country asks for. We don&apos;t knowingly collect anything about younger
          children. If you think a child sent
          us something, tell us and we will delete what we can find.
        </p>
      </Section>
      <Section title="Changes">
        <p>If this notice changes, the date at the top changes too. Important changes will also be announced on the site.</p>
      </Section>
    </InfoPage>
  )
}
