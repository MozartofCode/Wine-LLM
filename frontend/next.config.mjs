import { PHASE_PRODUCTION_BUILD } from "next/constants.js"

const dev = process.env.NODE_ENV === "development"
const origin = (url) => (url ? new URL(url.replace(/[{}]/g, "")).origin : "")
const nearMe = process.env.NEXT_PUBLIC_NEAR_ME === "1"
const turnstile = nearMe && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? "https://challenges.cloudflare.com" : ""

// What a page may load and talk to. Everything else is refused by the browser, so a
// script that got in somehow could not send anything to a stranger's server.
// Pages are built in advance, so Next.js's own small scripts need 'unsafe-inline'.
const contentPolicy = Object.entries({
  "default-src": "'self'",
  "script-src": `'self' 'unsafe-inline' ${dev ? "'unsafe-eval'" : ""} ${turnstile}`,
  "style-src": "'self' 'unsafe-inline'",
  "img-src": `'self' data: blob: ${nearMe ? origin(process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org") : ""}`,
  "font-src": "'self'",
  "connect-src": [
    "'self'",
    origin(process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"),
    process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ? origin(process.env.NEXT_PUBLIC_PLAUSIBLE_ENDPOINT || "https://plausible.io") : "",
    dev ? "ws:" : "",
  ].join(" "),
  "frame-src": turnstile || "'none'",
  "object-src": "'none'",
  "base-uri": "'self'",
  "form-action": "'self'",
  "frame-ancestors": "'none'",
})
  .map(([rule, allowed]) => `${rule} ${allowed.replace(/\s+/g, " ").trim()}`)
  .join("; ")

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentPolicy },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // Addresses can hold a search or a question. Other sites only learn which site you came from.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: `camera=(), microphone=(), payment=(), usb=(), geolocation=${nearMe ? "(self)" : "()"}` },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
  // Old addresses. Browsers keep the part after #, so old transfer links still work.
  async redirects() {
    return [
      { source: "/passport", destination: "/cellar", permanent: true },
      { source: "/practice", destination: "/play", permanent: true },
    ]
  },
  images: {
    unoptimized: true,
  },
}

// The sitemap and search tags are written at build time, so a missing address
// would quietly tell search engines the site lives on localhost.
function checkSiteUrl() {
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? ""
  const isPublic = /^https:\/\/[^/]+\.[^/]+/.test(url) && !/^https:\/\/(127\.|0\.0\.0\.0)/.test(url)
  if (!isPublic && process.env.ALLOW_LOCAL_SITE_URL !== "1") {
    throw new Error(
      `NEXT_PUBLIC_SITE_URL is "${url}". Set it to the site's public https address before building, ` +
        "or set ALLOW_LOCAL_SITE_URL=1 to try a production build on your own computer.",
    )
  }
  if (!process.env.NEXT_PUBLIC_CONTACT_EMAIL && process.env.ALLOW_LOCAL_SITE_URL !== "1") {
    throw new Error("Set NEXT_PUBLIC_CONTACT_EMAIL. The privacy notice and the terms must say how people can reach you.")
  }
}

export default function config(phase) {
  // "next lint" reports itself as a production build too.
  if (phase === PHASE_PRODUCTION_BUILD && !process.argv.includes("lint")) checkSiteUrl()
  return nextConfig
}
