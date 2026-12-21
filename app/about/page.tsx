import type { Metadata } from 'next'
import { profile, taglineLine } from '../../content/index.ts'
import { pageMetadata } from '../../src/lib/metadata.ts'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { AboutCard } from '../../src/ui/cards/about.tsx'
import { PersonJsonLd } from '../../src/ui/json-ld.tsx'

export const metadata: Metadata = pageMetadata({
  path: '/about',
  title: 'About',
  description: taglineLine(),
})

export default function AboutPage() {
  return (
    <PageFrame title="About">
      <AboutCard profile={profile} form="full" />
      <PersonJsonLd />
    </PageFrame>
  )
}
