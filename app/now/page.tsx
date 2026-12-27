import type { Metadata } from 'next'
import { nowItems, nowUpdatedAt } from '../../content/index.ts'
import { nowRead } from '../../src/lib/now-read.ts'
import { pageMetadata } from '../../src/lib/metadata.ts'
import { EmptyNote } from '../../src/plain/empty-note.tsx'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { SeenNow } from '../../src/plain/seen-now.tsx'
import { NowCard } from '../../src/ui/cards/now-item.tsx'
import { When } from '../../src/ui/cards/parts.tsx'

export const metadata: Metadata = pageMetadata({
  path: '/now',
  title: 'Now',
  description: 'What I am learning and building right now.',
})

export default function NowPage() {
  return (
    <PageFrame
      title="Now"
      lead={
        <p>
          Passing through: what I am learning and building. Updated <When value={nowUpdatedAt} />.
        </p>
      }
    >
      {nowItems.length === 0 ? (
        <EmptyNote />
      ) : (
        <div className="card-stack">
          {nowItems.map((item) => (
            <NowCard key={item.slug} item={item} form="full" />
          ))}
        </div>
      )}
      <SeenNow read={nowRead('/now')} />
    </PageFrame>
  )
}
