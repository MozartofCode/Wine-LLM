import { PHASE_PRODUCTION_BUILD } from "next/constants.js"

/** @type {import('next').NextConfig} */
const nextConfig = {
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
}

export default function config(phase) {
  // "next lint" reports itself as a production build too.
  if (phase === PHASE_PRODUCTION_BUILD && !process.argv.includes("lint")) checkSiteUrl()
  return nextConfig
}
