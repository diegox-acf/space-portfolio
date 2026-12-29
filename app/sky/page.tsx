import type { Metadata } from 'next'
import { pageMetadata } from '../../src/lib/metadata.ts'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { TonightSummary } from '../../src/plain/sky/tonight-summary.tsx'
import { StackList } from '../../src/plain/stack-list.tsx'

export const metadata: Metadata = pageMetadata({
  path: '/sky',
  title: 'Tonight’s sky',
  description: 'The Moon, the planets and the constellations over your city tonight.',
})

/** What the 3D sky shows, in words (feature 009, contracts/tonight.md › The plain page). */
export default function SkyPage() {
  return (
    <PageFrame title="Tonight’s sky">
      <TonightSummary />
      <section className="sky-stack">
        <h2 className="card-title">Diego’s stack</h2>
        <StackList level={3} />
      </section>
    </PageFrame>
  )
}
