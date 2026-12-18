import type { Metadata } from 'next'
import { colophon } from '../../content/index.ts'
import { pageMetadata } from '../../src/lib/metadata.ts'
import { PageFrame } from '../../src/plain/page-frame.tsx'
import { ContentLink } from '../../src/ui/cards/parts.tsx'

export const metadata: Metadata = pageMetadata({
  path: '/colophon',
  title: 'Colophon',
  description: 'How this site is built.',
})

export default function ColophonPage() {
  return (
    <PageFrame title="Colophon" lead={<p>How this site is built.</p>}>
      <div className="card-stack">
        {colophon.sections.map((section) => (
          <section key={section.title}>
            <h2 className="section-label">{section.title}</h2>
            <ul className="plain-list">
              {section.items.map((item) => (
                <li key={item.label}>
                  <span>
                    {item.href ? (
                      <ContentLink href={item.href}>{item.label}</ContentLink>
                    ) : (
                      item.label
                    )}
                    {item.note ? ` · ${item.note}` : null}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </PageFrame>
  )
}
