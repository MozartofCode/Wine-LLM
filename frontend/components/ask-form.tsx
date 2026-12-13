"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

/** One text field that opens another page with what was typed. */
export function AskForm({ to, param, label, placeholder, button }: { to: string; param: string; label: string; placeholder: string; button: string }) {
  const router = useRouter()
  const [text, setText] = useState("")

  return (
    <form
      action={to}
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim()) router.push(`${to}?${param}=${encodeURIComponent(text.trim())}`)
      }}
      className="flex gap-2"
    >
      <input
        name={param}
        aria-label={label}
        value={text}
        maxLength={param === "prompt" ? 600 : 100}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 rounded-lg border border-ink/25 bg-white px-4 py-3 text-base placeholder:text-ink/50"
      />
      <button type="submit" className="shrink-0 rounded-lg bg-bottle-800 px-5 text-base font-semibold text-white hover:bg-bottle-900">
        {button}
      </button>
    </form>
  )
}
