"use client"

import { useState } from "react"
import { secondary } from "@/lib/button-styles"

export function SaveCode({ code }: { code: string }) {
  const [message, setMessage] = useState("")

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setMessage("Copied.")
    } catch {
      setMessage("Your browser didn't allow copying. Select the words instead.")
    }
  }

  return (
    <div>
      <p className="select-all break-words rounded-lg border border-ink/20 bg-white px-4 py-3 text-lg font-semibold text-ink">{code}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={copy} className={secondary}>
          Copy the code
        </button>
        <span role="status" className="text-ink/75">
          {message}
        </span>
      </div>
      <p className="mt-3 max-w-lg text-sm leading-6 text-ink/70">
        Keep it somewhere safe, such as your notes app. It works like a password: anyone who has it can open and change your progress, and without it
        we can&apos;t find it for you.
      </p>
    </div>
  )
}
