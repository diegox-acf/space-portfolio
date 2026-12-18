import type { Metadata } from 'next'
import { profile } from '../../content/index.ts'
import { pageTitle } from '../../src/lib/metadata.ts'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { AboutCard } from '../../src/ui/cards/about.tsx'

export const metadata: Metadata = { title: pageTitle('About'), description: profile.tagline }

export default function AboutPage() {
  return (
    <PageFrame title="About">
      <AboutCard profile={profile} form="full" />
    </PageFrame>
  )
}
