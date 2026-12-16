"use client"

import Link from "next/link"
import { useId, useState, type FormEvent } from "react"
import { primary, textLink } from "@/lib/button-styles"
import { createProfile, openProfile } from "@/lib/profile"

const field = "min-w-0 flex-1 rounded-lg border border-ink/25 bg-white px-4 py-3 text-base text-ink placeholder:text-ink/50"

/** Pick a nickname, or come back with a code. */
export function SaveForm({ startWithCode = false }: { startWithCode?: boolean }) {
  const id = useId()
  const [hasCode, setHasCode] = useState(startWithCode)
  const [value, setValue] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy || !value.trim()) return
    setBusy(true)
    setError("")
    const wrong = await (hasCode ? openProfile(value) : createProfile(value))
    setBusy(false)
    if (wrong) setError(wrong)
  }

  return (
    <div>
      <form onSubmit={submit}>
        <label htmlFor={id} className="font-medium text-ink">
          {hasCode ? "Your save code" : "Pick a nickname"}
        </label>
        <div className="mt-2 flex max-w-lg flex-col gap-3 sm:flex-row">
          <input
            id={id}
            key={String(hasCode)}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={hasCode ? 120 : 30}
            placeholder={hasCode ? "six words with dashes" : "Grape Explorer"}
            autoComplete="off"
            autoCapitalize={hasCode ? "none" : undefined}
            spellCheck={false}
            aria-invalid={error !== ""}
            aria-describedby={`${id}-help`}
            className={field}
          />
          <button type="submit" disabled={busy || !value.trim()} className={primary}>
            {hasCode ? (busy ? "Opening" : "Open my progress") : busy ? "Saving" : "Save my progress"}
          </button>
        </div>
      </form>
      <p role="alert" className="mt-2 font-medium text-rose-800 empty:hidden">
        {error}
      </p>
      <p id={`${id}-help`} className="mt-3 max-w-lg text-sm leading-6 text-ink/70">
        {hasCode ? (
          "Anything already saved in this browser is added to it."
        ) : (
          <>
            No email and no password: you get a code that opens your progress anywhere. Don&apos;t use your real name. Saving is for people aged 13
            or older.{" "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
              What we store
            </Link>
          </>
        )}
      </p>
      <button
        type="button"
        onClick={() => {
          setHasCode(!hasCode)
          setValue("")
          setError("")
        }}
        className={`${textLink} mt-3`}
      >
        {hasCode ? "I don't have a code yet" : "I already have a code"}
      </button>
    </div>
  )
}
