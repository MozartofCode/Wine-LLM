"use client"

import { useEffect, useState } from "react"
import { SaveCode } from "@/components/profile/save-code"
import { SaveForm } from "@/components/profile/save-form"
import { dontAskAgain, wasAsked } from "@/lib/profile"
import { useProfile } from "@/lib/use-profile"

/** Shown under a finished lesson until it is used or turned down once. */
export function SavePrompt() {
  const profile = useProfile()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (profile === null && !wasAsked()) setOpen(true)
  }, [profile])

  if (!open || profile === undefined) return null

  return (
    <div className="mt-5 rounded-2xl bg-bottle-100 p-5 sm:p-6">
      {profile ? (
        <>
          <h3 className="text-xl font-semibold text-ink">Saved, {profile.nickname}</h3>
          <p className="mb-4 mt-1 leading-7 text-ink/80">This is your save code. Type it on any device to carry on from here.</p>
          <SaveCode code={profile.code} />
        </>
      ) : (
        <>
          <h3 className="text-xl font-semibold text-ink">Want to keep your progress on any device?</h3>
          <p className="mb-4 mt-1 leading-7 text-ink/80">It&apos;s already kept in this browser. Save it and you can carry on from your phone or another computer.</p>
          <SaveForm />
          <button
            type="button"
            onClick={() => {
              dontAskAgain()
              setOpen(false)
            }}
            className="mt-4 block font-medium text-ink/75 underline underline-offset-4 hover:text-ink"
          >
            Not now
          </button>
        </>
      )}
    </div>
  )
}
