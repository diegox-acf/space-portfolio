import type { Metadata } from 'next'
import { pageMetadata } from '../../src/lib/metadata.ts'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { StackList } from '../../src/plain/stack-list.tsx'

export const metadata: Metadata = pageMetadata({
  path: '/stack',
  title: 'Stack',
  description: 'The technologies I use, from core to occasional.',
})

export default function StackPage() {
  return (
    <PageFrame title="Stack" lead={<p>What I use, grouped by how often.</p>}>
      <StackList />
    </PageFrame>
  )
}
