import type { Metadata } from 'next'
import { Hanken_Grotesk, Young_Serif } from 'next/font/google'
import './globals.css'
import { Analytics } from '@/components/analytics'
import { AgeGate } from '@/components/age-gate'
import { SiteFooter } from '@/components/site-footer'
import { SITE } from '@/lib/site'

const body = Hanken_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--font-body' })
const display = Young_Serif({ weight: '400', subsets: ['latin', 'latin-ext'], variable: '--font-display' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  // Each page's own address without its filters, so one page is never listed twice.
  alternates: { canonical: './' },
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
        <Analytics />
      </body>
    </html>
  )
}
