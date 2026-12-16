"use client"

import { useEffect } from "react"
import { startSync } from "@/lib/profile"

export function ProfileSync() {
  useEffect(() => startSync(), [])
  return null
}
