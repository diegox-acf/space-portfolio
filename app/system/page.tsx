import type { Metadata } from 'next'
import { pageMetadata } from '../../src/lib/metadata.ts'
import { sitePages, type SitePage } from '../../src/lib/site-map.ts'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { InkLink } from '../../src/ui/ink-link.tsx'

export const metadata: Metadata = pageMetadata({
  path: '/system',
  title: 'Map',
  description: 'Every page on this site.',
})

const GROUPS: SitePage['group'][] = ['Pages', 'Projects', 'Experiments', 'Extras']

/** The map: every page, from src/lib/site-map.ts (FR-005). */
export default function MapPage() {
  return (
    <PageFrame title="Map" lead={<p>Every page on this site.</p>}>
      {GROUPS.map((group) => {
        const pages = sitePages.filter((page) => page.group === group)
        if (pages.length === 0) return null
        return (
          <section key={group} className="map-group">
            <h2 className="section-label">{group}</h2>
            <ul className="plain-list">
              {pages.map((page) => (
                <li key={page.path}>
                  <InkLink href={page.path}>{page.title}</InkLink>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </PageFrame>
  )
}
