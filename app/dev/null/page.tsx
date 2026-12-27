import type { Metadata } from 'next'
import { devNull } from '../../../content/index.ts'
import { pageMetadata } from '../../../src/lib/metadata.ts'
import { EmptyNote } from '../../../src/plain/empty-note.tsx'
import { PageFrame } from '../../../src/plain/page-frame.tsx'
import { VoidFeedPlain } from '../../../src/plain/void-feed-plain.tsx'
import { DevNullCard } from '../../../src/ui/cards/dev-null-entry.tsx'

export const metadata: Metadata = pageMetadata({
  path: '/dev/null',
  title: '/dev/null',
  description: 'Projects I abandoned, and what they taught me.',
})

export default function DevNullPage() {
  return (
    <PageFrame
      title="/dev/null"
      lead={<p>Things that fell in: projects I abandoned, and what they taught me.</p>}
    >
      {devNull.length === 0 ? (
        <EmptyNote />
      ) : (
        <div className="card-stack">
          {devNull.map((entry) => (
            <DevNullCard key={entry.slug} entry={entry} form="full" />
          ))}
        </div>
      )}
      <VoidFeedPlain />
    </PageFrame>
  )
}
