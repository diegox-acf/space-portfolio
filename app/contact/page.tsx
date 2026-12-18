import type { Metadata } from 'next'
import { profile } from '../../content/index.ts'
import { pageMetadata } from '../../src/lib/metadata.ts'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { ContactLinks } from '../../src/ui/cards/contact-links.tsx'

export const metadata: Metadata = pageMetadata({
  path: '/contact',
  title: 'Contact',
  description: `How to reach ${profile.nickname}.`,
})

export default function ContactPage() {
  return (
    <PageFrame title="Contact" lead={<p>The best ways to reach me.</p>}>
      <ContactLinks links={profile.links} />
    </PageFrame>
  )
}
