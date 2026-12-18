import type { Metadata } from 'next'
import { roles } from '../../content/index.ts'
import { pageTitle } from '../../src/lib/metadata.ts'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { RoleCard } from '../../src/ui/cards/role.tsx'

export const metadata: Metadata = {
  title: pageTitle('Experience'),
  description: 'Every role, newest first: what I did and what I shipped.',
}

export default function ExperiencePage() {
  return (
    <PageFrame title="Experience" lead={<p>The mission log: every role, newest first.</p>}>
      <div className="card-stack">
        {roles.map((role) => (
          <RoleCard key={role.slug} role={role} form="full" />
        ))}
      </div>
    </PageFrame>
  )
}
