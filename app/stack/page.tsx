import type { Metadata } from 'next'
import { stack } from '../../content/index.ts'
import { pageTitle } from '../../src/lib/metadata.ts'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { StackGroup } from '../../src/ui/cards/stack-group.tsx'

export const metadata: Metadata = {
  title: pageTitle('Stack'),
  description: 'The technologies I use, from core to occasional.',
}

const TIERS = [
  ['core', 'Core'],
  ['regular', 'Regular'],
  ['occasional', 'Occasional'],
] as const

export default function StackPage() {
  return (
    <PageFrame title="Stack" lead={<p>What I use, grouped by how often.</p>}>
      <div className="card-stack">
        {TIERS.map(([tier, title]) => (
          <StackGroup key={tier} title={title} items={stack.filter((item) => item.tier === tier)} />
        ))}
      </div>
    </PageFrame>
  )
}
