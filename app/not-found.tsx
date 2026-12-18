import type { Metadata } from 'next'
import { pageTitle } from '../src/lib/metadata.ts'
import { PageFrame } from '../src/plain/page-frame.tsx'
import { InkLink } from '../src/ui/ink-link.tsx'

export const metadata: Metadata = { title: pageTitle('404'), robots: { index: false } }

export default function NotFound() {
  return (
    <PageFrame
      title="404 · lost in space"
      lead={<p>This address drifted out of the solar system.</p>}
    >
      <ul className="link-row">
        <li>
          <InkLink href="/">Back to the home page</InkLink>
        </li>
        <li>
          <InkLink href="/system">The map of every page</InkLink>
        </li>
      </ul>
    </PageFrame>
  )
}
