"use client"

import { useEffect, useState } from "react"
import { loadProfile, subscribeProfile, type Profile } from "@/lib/profile"

/** Undefined until mounted, so server and first client render match. */
export function useProfile(): Profile | null | undefined {
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined)
  useEffect(() => {
    setProfile(loadProfile())
    return subscribeProfile(() => setProfile(loadProfile()))
  }, [])
  return profile
}
