"use client"

import { Children, useRef, useState, type ReactNode } from "react"
import { primary, secondary } from "@/lib/button-styles"

/** A lesson as short steps, one on screen at a time. The whole text stays one tap away. */
export function LessonSteps({ labels, children, after }: { labels: string[]; children: ReactNode; after?: ReactNode }) {
  const steps = Children.toArray(children)
  const [step, setStep] = useState(0)
  const [all, setAll] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  const last = steps.length - 1

  function go(to: number) {
    setStep(to)
    top.current?.scrollIntoView({ block: "start" })
  }

  return (
    <div ref={top} className="scroll-mt-20">
      {!all && (
        <div className="mb-6">
          <ol className="flex gap-1.5">
            {labels.map((label, i) => (
              <li key={i} className="flex-1">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Step ${i + 1}: ${label}`}
                  aria-current={i === step ? "step" : undefined}
                  className="block w-full py-2"
                >
                  <span className={`block h-1.5 rounded-full ${i <= step ? "bg-rose-700" : "bg-ink/15"}`} />
                </button>
              </li>
            ))}
          </ol>
          <p className="text-sm text-ink/65" aria-live="polite">
            Step {step + 1} of {steps.length}
          </p>
        </div>
      )}

      <div className={all ? "flex flex-col gap-10" : ""}>
        {steps.map((child, i) => (
          <div key={i} hidden={!all && i !== step}>
            {child}
          </div>
        ))}
      </div>

      {!all && (
        <div className="mt-8 flex items-center gap-3">
          {step > 0 && (
            <button type="button" onClick={() => go(step - 1)} className={secondary}>
              Back
            </button>
          )}
          {step < last && (
            <button type="button" onClick={() => go(step + 1)} className={`${primary} flex-1 sm:flex-none`}>
              {step === last - 1 ? "Take the quick check" : "Next"}
            </button>
          )}
        </div>
      )}
      <button type="button" onClick={() => setAll(!all)} className="mt-5 text-sm font-medium text-ink/65 underline underline-offset-4 hover:text-ink">
        {all ? "Show one step at a time" : "Show the whole lesson"}
      </button>
      {/* What to do next only makes sense once the lesson has been read. */}
      {(all || step === last) && after}
    </div>
  )
}
