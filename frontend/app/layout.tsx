import type { Metadata } from 'next'
import { Hanken_Grotesk, Young_Serif } from 'next/font/google'
import Script from 'next/script'
import './globals.css'
import { AgeGate } from '@/components/age-gate'
import { SiteFooter } from '@/components/site-footer'

const body = Hanken_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--font-body' })
const display = Young_Serif({ weight: '400', subsets: ['latin', 'latin-ext'], variable: '--font-display' })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'Pour Decisions',
  description: 'Learn wine properly: short lessons, practice that brings back what you forget, and 111,567 reviewed bottles to explore. Free, no account.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable}`}>
      <body>
        {children}
        <SiteFooter />
        <AgeGate />
        {/* Optional cookieless analytics: set NEXT_PUBLIC_PLAUSIBLE_DOMAIN to enable. */}
        {process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN && (
          <Script
            defer
            data-domain={process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN}
            src="https://plausible.io/js/script.js"
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  )
}
