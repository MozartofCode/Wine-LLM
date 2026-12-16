"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { Check, X } from "lucide-react"
import { Glass, STYLE_COLORS } from "@/components/glass"
import { RatingInput } from "@/components/rating-input"
import { Portrait } from "@/components/taste/portrait"
import { WinePickerInput } from "@/components/wine-picker-input"
import { GRAPES } from "@/content/learn/grapes"
import { primary, secondary, textLink } from "@/lib/button-styles"
import { MAX_NAME, MAX_NOTE, newTasting, tastingFromWine, type Tasting } from "@/lib/cellar"
import { loadProgress, localDayKey, saveTasting } from "@/lib/progress"
import { grapeName } from "@/lib/study/notes"
import { DEPTHS, DEPTH_NAMES, POUR_STYLES, aromasFor, comparedWith, glassColor, sipsFor, type PourStyle } from "@/lib/taste-guide"
import { closestGrapes, grapeOf } from "@/lib/taste-profile"
import type { Wine } from "@/lib/types"
import { fetchWinesByIds, parseIdsParam } from "@/lib/wine-ids"
import { shortWineTitle } from "@/lib/wine-format"

const STEPS = ["Pour", "Look", "Smell", "Sip", "Decide"] as const

export function TasteGuide() {
  const params = useSearchParams()
  const [draft, setDraft] = useState<Tasting | null>(null)
  const [step, setStep] = useState(0)
  const [saved, setSaved] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)

  // Start from a journal entry, a catalog wine, a grape, or nothing.
  useEffect(() => {
    const entry = loadProgress().tastings.find((t) => t.id === params.get("entry"))
    if (entry) return setDraft(entry)

    const today = localDayKey()
    const grape = GRAPES.find((g) => g.slug === params.get("grape"))
    setDraft(newTasting(today, grape && { variety: grape.variety, style: grape.color }))

    const [id] = parseIdsParam(params.get("wine"), 1)
    if (id == null) return
    let current = true
    fetchWinesByIds([id])
      .then(([wine]) => current && wine && setDraft(tastingFromWine(wine, today)))
      .catch(() => {}) // the name can still be typed
    return () => {
      current = false
    }
  }, [params])

  // A new step replaces the page, so move there as a new page would.
  useEffect(() => {
    if (!moved.current) return
    window.scrollTo({ top: 0 })
    heading.current?.focus({ preventScroll: true })
  }, [step, saved])

  if (!draft) return <div className="h-96 animate-pulse rounded-3xl bg-white" />

  const set = (change: Partial<Tasting>) => setDraft({ ...draft, ...change })
  const style = draft.style === "unknown" ? null : draft.style

  function go(next: number) {
    moved.current = true
    setStep(next)
  }

  function save() {
    const grape = grapeOf(draft!.variety)
    const fallback = grape ? `A ${grapeName(grape)}` : `A ${POUR_STYLES.find((s) => s.id === style)!.label.toLowerCase()}`
    const done = { ...draft!, name: draft!.name.trim() || fallback, note: draft!.note.trim() }
    saveTasting(done)
    setDraft(done)
    moved.current = true
    setSaved(true)
  }

  if (saved) return <Result tasting={draft} heading={heading} onEdit={() => (setSaved(false), setStep(0))} />

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:gap-14">
      <div className="min-w-0">
        <ol className="mb-8 flex gap-1.5 sm:gap-2" aria-label="Steps">
          {STEPS.map((name, i) => (
            <li key={name} className="flex-1">
              <button
                type="button"
                onClick={() => go(i)}
                disabled={i > step && !style}
                aria-current={i === step ? "step" : undefined}
                className={`w-full border-t-4 pt-2 text-left text-sm font-medium sm:text-base ${i <= step ? "border-rose-700 text-ink" : "border-ink/15 text-ink/65"}`}
              >
                {name}
              </button>
            </li>
          ))}
        </ol>

        {step === 0 && <Pour draft={draft} set={set} heading={heading} />}
        {step === 1 && style && <Look draft={draft} style={style} set={set} heading={heading} />}
        {step === 2 && style && <Smell draft={draft} style={style} set={set} heading={heading} />}
        {step === 3 && style && <Sip draft={draft} style={style} set={set} heading={heading} />}
        {step === 4 && style && <Decide draft={draft} set={set} heading={heading} />}

        <div className="mt-10 flex gap-3">
          {step > 0 && (
            <button type="button" onClick={() => go(step - 1)} className={secondary}>
              Back
            </button>
          )}
          {step < STEPS.length - 1 ? (
            <button type="button" disabled={!style} onClick={() => go(step + 1)} className={primary}>
              {style ? `Next: ${STEPS[step + 1].toLowerCase()}` : "Pick a color to start"}
            </button>
          ) : (
            <button type="button" onClick={save} className={primary}>
              Save to my journal
            </button>
          )}
        </div>
      </div>

      <aside className="hidden lg:block">
        <div className="sticky top-24 rounded-3xl border border-ink/10 bg-white p-4">
          <Portrait tasting={draft} className="w-full" />
          <p className="px-2 pb-2 text-center text-ink/70">{draft.name ? shortWineTitle(draft.name) : "Your glass"}</p>
        </div>
      </aside>
    </div>
  )
}

interface StepProps {
  draft: Tasting
  set: (change: Partial<Tasting>) => void
  heading: React.RefObject<HTMLHeadingElement | null>
}

function Title({ heading, children, about }: { heading: StepProps["heading"]; children: string; about: string }) {
  return (
    <header className="mb-7">
      <h1 ref={heading} tabIndex={-1} className="text-4xl text-ink focus:outline-none">
        {children}
      </h1>
      <p className="mt-2 max-w-xl text-lg leading-8 text-ink/75">{about}</p>
    </header>
  )
}

const field = "mt-2 w-full rounded-lg border border-ink/25 bg-white px-4 py-3 text-base text-ink placeholder:text-ink/50"
const picked = "border-bottle-800 bg-bottle-800 text-white"
const unpicked = "border-ink/25 bg-white text-ink hover:border-ink/50"

function Pour({ draft, set, heading }: StepProps) {
  const grapes = GRAPES.filter((g) => draft.style === "unknown" || g.color === draft.style)
  const fromCatalog = draft.wineId != null

  return (
    <>
      <Title heading={heading} about="Fill the glass a third full, so there's room to swirl. A small taste is plenty. Only taste if you are of legal drinking age.">
        What&apos;s in your glass?
      </Title>
      <div role="group" aria-label="Color" className="flex flex-wrap gap-3">
        {POUR_STYLES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={draft.style === s.id}
            onClick={() => set({ style: s.id, aromas: draft.style === s.id ? draft.aromas : [], tannin: s.id === "red" ? draft.tannin : null })}
            className={`flex items-center gap-2.5 rounded-full border py-2 pl-2 pr-5 font-semibold transition-colors ${draft.style === s.id ? picked : unpicked}`}
          >
            <Glass color={STYLE_COLORS[s.id]} className="h-9 w-9" />
            {s.label}
          </button>
        ))}
      </div>

      <div className="mt-8 max-w-xl space-y-6">
        {fromCatalog ? (
          <div>
            <p className="font-semibold text-ink">The wine</p>
            <p className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-ink/15 bg-white px-4 py-3">
              {shortWineTitle(draft.name)}
              <button type="button" onClick={() => set({ wineId: null, name: "" })} aria-label="Choose another wine" className="rounded-full p-1 text-ink/65 hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            </p>
          </div>
        ) : (
          <>
            <div>
              <label htmlFor="wine-name" className="font-semibold text-ink">
                Its name, if you like
              </label>
              <input id="wine-name" value={draft.name} maxLength={MAX_NAME} onChange={(e) => set({ name: e.target.value })} placeholder="What the label says" className={field} />
            </div>
            <div>
              <p className="mb-2 font-semibold text-ink">Or find it in the catalog</p>
              <WinePickerInput
                excludeIds={[]}
                label="Find your wine"
                placeholder="Winery, name or grape"
                onSelect={(wine: Wine) => {
                  const { wineId, name, variety, country, style } = tastingFromWine(wine, draft.at)
                  set({ wineId, name, variety, country, style })
                }}
              />
            </div>
          </>
        )}
        {!fromCatalog && (
          <div>
            <label htmlFor="grape" className="font-semibold text-ink">
              Grape
            </label>
            <select id="grape" value={draft.variety ?? ""} onChange={(e) => set({ variety: e.target.value || null })} className={field}>
              <option value="">I don&apos;t know, or it isn&apos;t listed</option>
              {draft.variety && !grapes.some((g) => g.variety === draft.variety) && <option value={draft.variety}>{draft.variety}</option>}
              {grapes.map((g) => (
                <option key={g.slug} value={g.variety}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </>
  )
}

function Look({ draft, style, set, heading }: StepProps & { style: PourStyle }) {
  return (
    <>
      <Title heading={heading} about="Tilt the glass over something white, like a sheet of paper. How deep is the color?">
        Look
      </Title>
      <div role="group" aria-label="Depth of color" className="grid max-w-xl grid-cols-3 gap-3">
        {DEPTHS[style].map((color, i) => (
          <button
            key={color}
            type="button"
            aria-pressed={draft.depth === i + 1}
            onClick={() => set({ depth: i + 1 })}
            className={`flex flex-col items-center gap-3 rounded-3xl border-2 bg-white py-6 font-semibold text-ink transition-colors ${draft.depth === i + 1 ? "border-bottle-800" : "border-ink/10 hover:border-ink/40"}`}
          >
            <Glass color={color} className="h-16 w-16 sm:h-24 sm:w-24" />
            {DEPTH_NAMES[i]}
          </button>
        ))}
      </div>
    </>
  )
}

function Smell({ draft, style, set, heading }: StepProps & { style: PourStyle }) {
  const toggle = (a: string) => set({ aromas: draft.aromas.includes(a) ? draft.aromas.filter((x) => x !== a) : [...draft.aromas, a] })
  return (
    <>
      <Title heading={heading} about="Swirl, then take one short sniff and one long one. Pick anything it reminds you of. There are no wrong answers.">
        Smell
      </Title>
      <div className="space-y-6">
        {aromasFor(style).map((family) => (
          <fieldset key={family.name}>
            <legend className="font-semibold text-ink">{family.name}</legend>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {family.aromas.map((a) => {
                const on = draft.aromas.includes(a)
                return (
                  <button key={a} type="button" aria-pressed={on} onClick={() => toggle(a)} className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 transition-colors ${on ? picked : unpicked}`}>
                    {on && <Check className="h-4 w-4" aria-hidden />}
                    {a}
                  </button>
                )
              })}
            </div>
          </fieldset>
        ))}
      </div>
      <p className="mt-6 text-ink/70">
        Can&apos;t find the word?{" "}
        <Link href="/learn/taste/aromas" target="_blank" className={textLink}>
          Read how to name a smell
        </Link>{" "}
        (opens a new tab).
      </p>
    </>
  )
}

function Sip({ draft, style, set, heading }: StepProps & { style: PourStyle }) {
  return (
    <>
      <Title heading={heading} about="Take a slightly bigger sip than usual and let it coat your mouth. Skip any you aren't sure about.">
        Sip
      </Title>
      <div className="max-w-xl space-y-8">
        {sipsFor(style).map((s) => (
          <fieldset key={s.trait}>
            <legend className="font-semibold text-ink">{s.name}</legend>
            <p className="text-ink/70">{s.how}</p>
            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => {
                const on = draft[s.trait] === n
                return (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${s.name} ${n} of 5${n === 1 ? `, ${s.low.toLowerCase()}` : n === 5 ? `, ${s.high.toLowerCase()}` : ""}`}
                    onClick={() => set({ [s.trait]: on ? null : n })}
                    className={`h-12 rounded-lg border text-lg font-semibold transition-colors ${on ? picked : unpicked}`}
                  >
                    {n}
                  </button>
                )
              })}
            </div>
            <p className="mt-1.5 flex justify-between text-sm text-ink/65" aria-hidden>
              <span>{s.low}</span>
              <span>{s.high}</span>
            </p>
          </fieldset>
        ))}
      </div>
    </>
  )
}

function Decide({ draft, set, heading }: StepProps) {
  return (
    <>
      <Title heading={heading} about="Count how long the flavor stays after you swallow or spit. Then the only question that matters: do you like it?">
        Decide
      </Title>
      <div className="max-w-xl space-y-8">
        <RatingInput value={draft.rating} onChange={(rating) => set({ rating })} color={glassColor(draft)} />
        <div>
          <label htmlFor="note" className="font-semibold text-ink">
            Anything to remember?
          </label>
          <textarea id="note" rows={4} maxLength={MAX_NOTE} value={draft.note} onChange={(e) => set({ note: e.target.value })} placeholder="Where you were, what you ate, who brought it" className={field} />
        </div>
      </div>
    </>
  )
}

function Result({ tasting, heading, onEdit }: { tasting: Tasting; heading: StepProps["heading"]; onEdit: () => void }) {
  const grape = grapeOf(tasting.variety)
  const matches = closestGrapes(tasting, 4).filter((m) => m.grape !== grape).slice(0, 3)
  const { described, differences } = grape ? comparedWith(tasting, grape.profile) : { described: 0, differences: [] }
  const name = grape && grapeName(grape)

  return (
    <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
      <div className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-8">
        <Portrait tasting={tasting} className="w-full" />
        <p className="mt-2 text-center font-display text-xl text-ink">{shortWineTitle(tasting.name)}</p>
      </div>
      <div>
        <h1 ref={heading} tabIndex={-1} className="text-4xl text-ink focus:outline-none">
          Saved to your journal
        </h1>

        {grape && described > 0 && (
          <section className="mt-6">
            <h2 className="text-2xl text-ink">Next to a typical {name}</h2>
            <p className="mt-2 leading-7 text-ink/75">
              {differences.length === 0
                ? `What you tasted is just how ${name} usually is. Your palate and the textbook agree.`
                : `Yours is ${differences.join(" and ")} than most. That can come from where it grew, how it was made, or simply how you taste.`}
            </p>
            <Link href={`/learn/grapes/${grape.slug}`} className={`${textLink} mt-2 inline-block`}>
              Learn about {name}
            </Link>
          </section>
        )}

        {matches.length > 0 && (
          <section className="mt-8">
            <h2 className="text-2xl text-ink">{!grape ? "Your glass looks most like" : (tasting.rating ?? 5) > 2 ? "If you like this, try" : "Built much the same"}</h2>
            <p className="mt-1 text-ink/70">{grape ? "Grapes with a similar build." : "A guess from what you wrote, not a verdict."}</p>
            <ul className="mt-3 divide-y divide-ink/10 border-y border-ink/10">
              {matches.map((m) => (
                <li key={m.grape.slug} className="flex items-center gap-4 py-3">
                  <Glass color={STYLE_COLORS[m.grape.color]} className="h-9 w-9" />
                  <span>
                    <Link href={`/learn/grapes/${m.grape.slug}`} className="font-semibold text-ink hover:underline">
                      {grapeName(m.grape)}
                    </Link>
                    <span className="block text-ink/70">{m.shared.length > 0 ? `Also known for ${m.shared.join(", ")}` : m.grape.signature}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/cellar?tab=journal" className={primary}>
            Open my journal
          </Link>
          <button type="button" onClick={onEdit} className={secondary}>
            Change something
          </button>
        </div>
      </div>
    </div>
  )
}
