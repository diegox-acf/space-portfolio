import type { Metadata } from 'next'
import { pageTitle } from '../../src/lib/metadata.ts'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { InkLink } from '../../src/ui/ink-link.tsx'

// A forward to the home section that works without scripting (research R2, FR-031).
export const metadata: Metadata = { title: pageTitle('Extras'), robots: { index: false } }

export default function ExtrasForward() {
  return (
    <PageFrame title="Extras">
      <meta httpEquiv="refresh" content="0; url=/#extras" />
      <p>
        <InkLink href="/#extras">Go to Extras on the home page</InkLink>
      </p>
    </PageFrame>
  )
}
