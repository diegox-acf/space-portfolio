import type { Metadata } from 'next'
import { pageTitle } from '../../src/lib/metadata.ts'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { InkLink } from '../../src/ui/ink-link.tsx'

// A forward to the home section that works without scripting (research R2, FR-031).
export const metadata: Metadata = { title: pageTitle('Projects'), robots: { index: false } }

export default function ProjectsForward() {
  return (
    <PageFrame title="Projects">
      <meta httpEquiv="refresh" content="0; url=/#projects" />
      <p>
        <InkLink href="/#projects">Go to Projects on the home page</InkLink>
      </p>
    </PageFrame>
  )
}
