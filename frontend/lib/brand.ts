/** The site's name, in one place. Page titles get it from app/layout.tsx. */
export const BRAND = "Vine & Learn"

/** Who runs the site. The privacy notice has to name someone, and say how to reach them. */
export const OPERATOR = "Bertan Berker"
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || null
export const CONTACT_URL = CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}` : "https://github.com/MozartofCode/Wine-LLM/issues"

/** Change this whenever the terms or the privacy notice change. */
export const LEGAL_UPDATED = "December 14, 2026"
