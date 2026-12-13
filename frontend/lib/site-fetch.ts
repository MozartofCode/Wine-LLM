import "server-only"
import { API_URL } from "@/lib/api"

/** For pages made on the server: tells the API that the website is asking, not one busy visitor. */
export function siteFetch(path: string, init?: RequestInit) {
  const key = process.env.SITE_KEY
  return fetch(`${API_URL}${path}`, { ...init, headers: key ? { "X-Site-Key": key } : undefined })
}
