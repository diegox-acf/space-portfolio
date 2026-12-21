import type { Metadata } from 'next'
import { taglineLine } from '../content/index.ts'
import { pageMetadata } from '../src/lib/metadata.ts'
import { Hero } from '../src/plain/home/hero.tsx'
import { HomeSections } from '../src/plain/home/sections.tsx'
import { PersonJsonLd } from '../src/ui/json-ld.tsx'

export const metadata: Metadata = pageMetadata({ path: '/', description: taglineLine() })

export default function HomePage() {
  return (
    <main id="main" tabIndex={-1} className="page">
      <Hero />
      <HomeSections />
      <PersonJsonLd />
    </main>
  )
}
