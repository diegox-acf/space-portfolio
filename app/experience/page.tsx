import type { Metadata } from 'next'
import { roles } from '../../content/index.ts'
import { pageMetadata } from '../../src/lib/metadata.ts'
import { EmptyNote } from '../../src/plain/empty-note.tsx'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { RoleCard } from '../../src/ui/cards/role.tsx'

export const metadata: Metadata = pageMetadata({
  path: '/experience',
  title: 'Experience',
  description: 'Every role, newest first: what I did and what I shipped.',
})

export default function ExperiencePage() {
  return (
    <PageFrame title="Experience" lead={<p>The mission log: every role, newest first.</p>}>
      {roles.length === 0 ? (
        <EmptyNote />
      ) : (
        <div className="card-stack">
          {roles.map((role) => (
            <RoleCard key={role.slug} role={role} form="full" />
          ))}
        </div>
      )}
    </PageFrame>
  )
}
