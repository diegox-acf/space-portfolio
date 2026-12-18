import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { profile } from '../content/index.ts'
import { pageTitle } from '../src/lib/metadata.ts'
import { BOOT_SCRIPT } from '../src/plain/boot-script.ts'
import { palette } from '../tokens/generated/tokens.ts'
import './globals.css'

export const metadata: Metadata = {
  title: pageTitle(),
  description: profile.tagline,
}

export const viewport: Viewport = {
  themeColor: palette.sky,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The boot script sets data-js and data-motion before React loads.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-70 focus:rounded-field focus:bg-cream focus:px-4 focus:py-2 focus:text-ink"
        >
          Skip to content
        </a>
        {/* Site header: T038 */}
        {children}
        {/* Site footer: T038 */}
        <div className="grain" aria-hidden="true" />
      </body>
    </html>
  )
}
