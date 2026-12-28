import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { experiments, extras, projects, site, taglineLine } from '../content/index.ts'
import { destinationPaths } from '../src/lib/destinations.ts'
import { pageTitle, robotsFor } from '../src/lib/metadata.ts'
import { BOOT_SCRIPT } from '../src/plain/boot-script.ts'
import { ShipCursor } from '../src/plain/ship-cursor.tsx'
import { SiteFooter } from '../src/plain/site-footer.tsx'
import { SiteHeader } from '../src/plain/site-header.tsx'
import { TerminalHost } from '../src/plain/terminal-host.tsx'
import { UniverseGate } from '../src/plain/universe-gate.tsx'
import { Announcer } from '../src/ui/announcer.tsx'
import { FailureNotice } from '../src/ui/failure-notice.tsx'
import { Grain } from '../src/ui/grain.tsx'
import { palette } from '../tokens/generated/tokens.ts'
import './globals.css'

export const metadata: Metadata = {
  // Relative addresses in page metadata (canonical, og:image) are resolved against this (FR-023).
  metadataBase: new URL(site.url),
  title: pageTitle(),
  description: taglineLine(),
  icons: { icon: { url: '/favicon.svg', type: 'image/svg+xml' } },
  // Pages replace this whole; it catches a page that forgets the helpers (FR-025).
  robots: robotsFor(true),
}

export const viewport: Viewport = {
  themeColor: palette.sky,
}

/** Where a shared link can arrive: handed in, so the pages' own code carries no content list. */
const places = destinationPaths({ projects, experiments, extras })

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The boot script sets data-js, data-motion and a provisional data-view before React loads.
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
        <FailureNotice places={places} />
        <SiteHeader places={places} />
        {children}
        <SiteFooter />
        <Grain />
        <Announcer />
        <UniverseGate places={places} />
        <TerminalHost />
        <ShipCursor />
      </body>
    </html>
  )
}
