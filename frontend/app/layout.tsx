import type { Metadata } from 'next'
import { Hanken_Grotesk, Young_Serif } from 'next/font/google'
import './globals.css'
import { Analytics } from '@/components/analytics'
import { AgeGate } from '@/components/age-gate'
import { PointsToast } from '@/components/points-toast'
import { SiteFooter } from '@/components/site-footer'
import { SITE } from '@/lib/site'

const body = Hanken_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--font-body' })
const display = Young_Serif({ weight: '400', subsets: ['latin', 'latin-ext'], variable: '--font-display' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  // Each page's own address without its filters, so one page is never listed twice.
  alternates: { canonical: './' },
  title: 'Pour Decisions',
  description: 'Learn wine by tasting, playing and asking: short lessons, daily games, a guided tasting, and a cellar for the bottles you love. Free, no account.',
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
        <PointsToast />
        <AgeGate />
        <Analytics />
      </body>
    </html>
  )
}
