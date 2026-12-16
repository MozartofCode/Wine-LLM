"use client"

import { useEffect, useRef, useState } from "react"
import { SaveCode } from "@/components/profile/save-code"
import { SaveForm } from "@/components/profile/save-form"
import { secondary } from "@/lib/button-styles"
import { deleteProfile, signOut } from "@/lib/profile"
import { useProfile } from "@/lib/use-profile"

export function ProfileCard() {
  const profile = useProfile()
  const section = useRef<HTMLElement>(null)
  const [showCode, setShowCode] = useState(false)
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)

  // The cellar is drawn after the page opens, too late for the browser to find the # itself.
  useEffect(() => {
    if (window.location.hash === "#saved-profile") section.current?.scrollIntoView()
  }, [])

  async function run(question: string, action: () => Promise<string | null>, done: string) {
    if (!window.confirm(question)) return
    setBusy(true)
    setMessage((await action()) ?? done)
    setBusy(false)
    setShowCode(false)
  }

  return (
    <section ref={section} id="saved-profile" className="mt-14 scroll-mt-24 border-t border-ink/10 pt-8" aria-labelledby="profile-title">
      <h2 id="profile-title" className="text-2xl text-ink">
        {profile ? `Saved as ${profile.nickname}` : "Use it on any device"}
      </h2>
      {profile === undefined ? (
        <div className="mt-4 h-28" />
      ) : profile ? (
        <>
          <p className="mt-2 max-w-2xl leading-7 text-ink/70">
            {profile.unsaved ? "Your latest changes are waiting to be saved." : "Everything is saved."} Open your progress on another device with your
            save code.
          </p>
          <div className="mt-4">
            {showCode ? (
              <SaveCode code={profile.code} />
            ) : (
              <button type="button" onClick={() => setShowCode(true)} className={secondary}>
                Show my save code
              </button>
            )}
          </div>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(
                  "Sign out and remove your progress from this browser? You need your save code to open it again.",
                  signOut,
                  "Signed out. Nothing of yours is left in this browser.",
                )
              }
              className="font-medium text-ink/75 underline underline-offset-4 hover:text-ink"
            >
              Sign out on this device
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(
                  "Delete your saved profile from our server? This can't be undone, and the code stops working. This browser keeps its own copy.",
                  deleteProfile,
                  "Your saved profile is deleted. Your progress is still in this browser.",
                )
              }
              className="font-medium text-rose-800 underline underline-offset-4 hover:text-rose-950"
            >
              Delete my saved profile
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mb-4 mt-2 max-w-2xl leading-7 text-ink/70">
            Your lessons, games and cellar are kept in this browser. Save them to carry on from another device too.
          </p>
          <SaveForm />
        </>
      )}
      <p role="status" className="mt-3 font-medium text-bottle-800 empty:hidden">
        {message}
      </p>
    </section>
  )
}
