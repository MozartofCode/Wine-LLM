import { BRAND } from "@/lib/brand"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Clock, Lightbulb } from "lucide-react"
import { Glass, grapeColor } from "@/components/glass"
import { JsonLd } from "@/components/json-ld"
import { Nav } from "@/components/nav"
import { FlavorRadar } from "@/components/learn/flavor-radar"
import { LessonActions } from "@/components/learn/lesson-actions"
import { LessonSteps } from "@/components/learn/lesson-steps"
import { LessonQuiz } from "@/components/learn/lesson-quiz"
import { Breadcrumb, LinkRows, Passages } from "@/components/learn/reference"
import { RegionMap } from "@/components/learn/region-map"
import { TasteIt } from "@/components/learn/taste-it"
import { LESSONS, getLesson, getTrack, lessonStamp, lessonsFor, type Lesson } from "@/content/learn"
import { elsewhere, lessonHref, relatedTo, shortName } from "@/lib/learn/library"
import { absolute, breadcrumbs, describe, pageMeta } from "@/lib/site"

export function generateStaticParams() {
  return LESSONS.map((l) => ({ track: l.track, slug: l.slug }))
}

/** Titles say what people look for: a grape's taste, a country's regions. */
function searchTitle(l: Lesson): string {
  if (l.track === "grapes") return `${l.title}: taste, regions and food`
  if (l.track === "regions") return `${l.title} wine guide: regions and grapes`
  return l.title
}

function searchDescription(l: Lesson): string {
  if (l.track !== "grapes") return l.summary
  const [taste, , food] = l.sections[0].points!
  return describe(l.summary, `Tastes like ${taste.text}.`, `Eat it with ${food.text.charAt(0).toLowerCase() + food.text.slice(1)}.`)
}

export async function generateMetadata({ params }: { params: Promise<{ track: string; slug: string }> }) {
  const { track, slug } = await params
  const lesson = getLesson(track, slug)
  if (!lesson) return {}
  return pageMeta({ title: `${searchTitle(lesson)}`, description: searchDescription(lesson), path: lessonHref(lesson) })
}

export default async function LessonPage({ params }: { params: Promise<{ track: string; slug: string }> }) {
  const { track, slug } = await params
  const lesson = getLesson(track, slug)
  const t = getTrack(track)
  if (!lesson || !t) notFound()

  const siblings = lessonsFor(lesson.track)
  const index = siblings.findIndex((l) => l.slug === lesson.slug)
  const next = siblings[index + 1]
  const related = relatedTo(lesson)

  return (
    <div className="min-h-screen">
      <JsonLd
        graph={[
          {
            "@type": "LearningResource",
            name: lesson.title,
            description: lesson.summary,
            url: absolute(lessonHref(lesson)),
            learningResourceType: "Lesson",
            educationalLevel: lesson.level,
            timeRequired: `PT${lesson.minutes}M`,
            inLanguage: "en",
            isAccessibleForFree: true,
            provider: { "@type": "Organization", name: BRAND, url: absolute("/") },
          },
          breadcrumbs([["The course", "/journey"], [t.title, `/learn/${t.id}`], [lesson.title, lessonHref(lesson)]]),
        ]}
      />
      <Nav />
      <main className="container mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <Breadcrumb items={[["The course", "/journey"], [t.title, `/learn/${t.id}`]]} />

        <header className="mt-3">
          {lesson.track === "grapes" && <Glass color={grapeColor(lesson.slug)} className="h-14 w-14" />}
          <h1 className="mt-2 text-3xl text-ink sm:text-4xl">{lesson.title}</h1>
          <p className="mt-2 text-lg text-ink/75">{lesson.summary}</p>
          <p className="mt-3 flex items-center gap-4 text-sm text-ink/65">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4" /> {lesson.minutes} min
            </span>
            <span>
              Lesson {index + 1} of {siblings.length}
            </span>
          </p>
        </header>

        <div className="mt-8">
          <LessonSteps
            labels={[...lesson.sections.map((s, i) => s.heading ?? (i === 0 ? "Start" : `Part ${i + 1}`)), "Quick check"]}
            after={
              <>

        {lesson.tasteIt && (
          <div className="mt-10">
            <TasteIt {...lesson.tasteIt} />
          </div>
        )}

        <div className="mt-10">
          <LessonActions
            ask={lesson.ask}
            findNear={lesson.findNear}
            taste={lesson.track === "grapes" ? { grape: lesson.slug, label: `Taste a ${shortName(lesson.title)}` } : { label: "Use the tasting guide" }}
          />
        </div>

        {next && (
          <Link href={`/learn/${t.id}/${next.slug}`} className="mt-10 block rounded-3xl bg-bottle-800 p-5 text-white hover:bg-bottle-900 sm:p-6">
            <span className="block text-sm text-bottle-100">Next lesson</span>
            <span className="font-display text-xl">{next.title}</span>
          </Link>
        )}
              </>
            }
          >
            {lesson.sections.map((s, i) => (
              <section key={i} className="max-w-prose">
                {s.heading && <h2 className="text-2xl text-ink">{s.heading}</h2>}
                {s.body.map((p, j) => (
                  <p key={j} className="mt-3 text-[17px] leading-8 text-ink/80">
                    {p}
                  </p>
                ))}
                {s.points && (
                  <dl className="mt-4 divide-y divide-ink/10 overflow-hidden rounded-2xl border border-ink/10 bg-white">
                    {s.points.map((pt) => (
                      <div key={pt.label} className="grid gap-0.5 px-4 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
                        <dt className="text-sm font-semibold text-rose-900">{pt.label}</dt>
                        <dd className="leading-6 text-ink/80">{pt.text}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {s.tip && (
                  <p className="mt-4 flex gap-2.5 rounded-2xl bg-amber-50 px-4 py-3 leading-6 text-amber-950">
                    <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                    {s.tip}
                  </p>
                )}
                {i === 0 && (lesson.profile || lesson.mapCountries) && (
                  <div className={`mt-6 grid gap-4 ${lesson.profile && lesson.mapCountries ? "sm:grid-cols-2" : ""}`}>
                    {lesson.profile && <FlavorRadar profile={lesson.profile} name={lesson.title} />}
                    {lesson.mapCountries && <RegionMap countries={lesson.mapCountries} />}
                  </div>
                )}
              </section>
            ))}
            <LessonQuiz questions={lesson.quiz} stampId={lessonStamp(lesson.track, lesson.slug)} />
          </LessonSteps>
        </div>
        <details className="group mt-10 border-t border-ink/10 pt-5">
          <summary className="cursor-pointer font-semibold text-ink">Related lessons and words</summary>
          <div className="mt-5 space-y-8">
            <LinkRows
              rows={[
                { label: "Grapes here", links: related.grapes.map((g) => ({ name: shortName(g.name), href: `/learn/grapes/${g.slug}` })) },
                { label: "Places", links: related.places.map((p) => ({ name: p.name, href: `/learn/places/${p.slug}` })) },
                { label: "Wine words", links: related.terms.map((w) => ({ name: w.term, href: `/learn/glossary/${w.slug}` })) },
              ]}
            />
            <Passages title={`${shortName(lesson.title)} in other lessons`} passages={elsewhere(lesson)} />
          </div>
        </details>

        <p className="mt-6">
          <Link href={`/learn/${t.id}`} className="font-medium text-rose-700 underline underline-offset-4 hover:text-rose-900">
            All {t.title} lessons
          </Link>
        </p>
      </main>
    </div>
  )
}
