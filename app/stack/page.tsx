import type { Metadata } from 'next'
import { stack } from '../../content/index.ts'
import { pageMetadata } from '../../src/lib/metadata.ts'
import { EmptyNote } from '../../src/plain/empty-note.tsx'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { StackGroup } from '../../src/ui/cards/stack-group.tsx'

export const metadata: Metadata = pageMetadata({
  path: '/stack',
  title: 'Stack',
  description: 'The technologies I use, from core to occasional.',
})

const TIERS = [
  ['core', 'Core'],
  ['regular', 'Regular'],
  ['occasional', 'Occasional'],
] as const

export default function StackPage() {
  return (
    <PageFrame title="Stack" lead={<p>What I use, grouped by how often.</p>}>
      {stack.length === 0 ? (
        <EmptyNote />
      ) : (
        <div className="card-stack">
          {TIERS.map(([tier, title]) => {
            const items = stack.filter((item) => item.tier === tier)
            return items.length > 0 ? <StackGroup key={tier} title={title} items={items} /> : null
          })}
        </div>
      )}
    </PageFrame>
  )
}
