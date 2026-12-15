"use client"

import { BRAND } from "@/lib/brand"
import { useRef, useState } from "react"
import { secondary } from "@/lib/button-styles"
import { exportProgressCode, importProgressJson, loadProgress, localDayKey } from "@/lib/progress"

const MAX_FILE = 5_000_000

/** Everything lives in this browser, so a copy matters. */
export function Backup() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState("")

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(loadProgress())], { type: "application/json" }))
    const a = document.createElement("a")
    a.href = url
    a.download = `vine-and-learn-${localDayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMessage("Backup downloaded.")
  }

  async function restore(file: File | undefined) {
    if (!file) return
    if (!window.confirm("Replace everything saved in this browser with the backup?")) return
    const ok = file.size <= MAX_FILE && importProgressJson(await file.text())
    setMessage(ok ? "Backup restored." : `That file isn't a ${BRAND} backup. Nothing was changed.`)
  }

  async function copyLink() {
    const url = `${window.location.origin}/cellar#import=${exportProgressCode()}`
    try {
      await navigator.clipboard.writeText(url)
      setMessage("Link copied. Open it on your other device.")
    } catch {
      window.prompt("Copy this link and open it on your other device:", url)
    }
  }

  return (
    <section className="mt-14 border-t border-ink/10 pt-8" aria-labelledby="backup-title">
      <h2 id="backup-title" className="text-2xl text-ink">
        Keep it safe
      </h2>
      <p className="mt-2 max-w-2xl leading-7 text-ink/70">
        There are no accounts, so your cellar lives only in this browser. Clearing the browser&apos;s data erases it. Download a backup now and
        then, or copy a private link to move everything to another device. Anyone with the link can see your cellar.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={download} className={secondary}>
          Download a backup
        </button>
        <button type="button" onClick={() => fileInput.current?.click()} className={secondary}>
          Restore a backup
        </button>
        <button type="button" onClick={copyLink} className={secondary}>
          Copy a transfer link
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            restore(e.target.files?.[0])
            e.target.value = ""
          }}
        />
      </div>
      <p role="status" className="mt-3 min-h-6 text-ink/75">
        {message}
      </p>
    </section>
  )
}
