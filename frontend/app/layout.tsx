import { BRAND } from "@/lib/brand"
import type { Metadata } from 'next'
import { Hanken_Grotesk, Young_Serif } from 'next/font/google'
import './globals.css'
import { Analytics } from '@/components/analytics'
import { PointsToast } from '@/components/points-toast'
import { ProfileSync } from '@/components/profile/profile-sync'
import { SiteFooter } from '@/components/site-footer'
import { SITE } from '@/lib/site'

const body = Hanken_Grotesk({ subsets: ['latin', 'latin-ext'], variable: '--font-body' })
const display = Young_Serif({ weight: '400', subsets: ['latin', 'latin-ext'], variable: '--font-display' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  // Each page's own address without its filters, so one page is never listed twice.
  alternates: { canonical: './' },
  title: { default: `${BRAND}: learn wine a few minutes a day`, template: `%s | ${BRAND}` },
  description: 'Learn wine a few minutes a day: one short lesson, five review cards and a quick game. Free and educational, with a tasting guide and a journal of your own. Nothing is sold, and no email or password is needed.',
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
        <ProfileSync />
        <Analytics />
      </body>
    </html>
  )
}
