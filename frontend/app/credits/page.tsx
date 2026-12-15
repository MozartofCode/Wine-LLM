import { ContactLink, InfoPage, Section } from "@/components/info-page"
import { NEAR_ME } from "@/lib/features"
import { textLink } from "@/lib/button-styles"
import { pageMeta } from "@/lib/site"

export const metadata = pageMeta({
  title: "Sources and credits",
  description: "Where the wine reviews, maps, fonts and icons on this site come from, and their licences.",
  path: "/credits",
})

function Out({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={textLink}>
      {children}
    </a>
  )
}

export default function CreditsPage() {
  return (
    <InfoPage title="Sources and credits" intro={<p>This site stands on other people&apos;s work. Thank you to all of them.</p>}>
      <Section title="Wine reviews">
        <p>
          Reviews, scores and prices come from the <Out href="https://www.kaggle.com/datasets/zynicide/wine-reviews">Wine Reviews dataset</Out>{" "}
          published on Kaggle by zackthoutt, who collected it from WineEnthusiast in 2017. The dataset is listed under{" "}
          <Out href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</Out>: free to use with credit, not for commercial purposes,
          and shared under the same terms.
        </p>
        <p>
          The words are the critics&apos; own, so we show only one short line of each review and never the whole text. Each wine&apos;s page names the critic
          when the dataset does. We left out wines without a price, and hide the grape&apos;s name in some lines for the games. Our search and the wine
          guide read the full reviews to find and describe wines. WineEnthusiast isn&apos;t connected with this site and doesn&apos;t endorse it.
        </p>
      </Section>
      <Section title="World map">
        <p>
          Adapted from{" "}
          <Out href="https://commons.wikimedia.org/wiki/File:Simple_World_Map.svg">Simple World Map</Out> by Al MacDonald, edited by Fritz Lekschas,
          under <Out href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</Out>. We simplified it and changed the colors. Our version is
          available under the same licence.
        </p>
      </Section>
      {NEAR_ME && (
        <Section title="Places near you">
          <p>
            Map data © <Out href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</Out>, under the Open Database License.
          </p>
        </Section>
      )}
      <Section title="Fonts and icons">
        <p>
          Young Serif and Hanken Grotesk, under the SIL Open Font License. Icons from <Out href="https://lucide.dev">Lucide</Out>, under the ISC
          License.
        </p>
      </Section>
      <Section title="Something missing or wrong?">
        <p>
          If your work appears here and you want the credit changed or the work removed, write through <ContactLink />.
        </p>
      </Section>
    </InfoPage>
  )
}
