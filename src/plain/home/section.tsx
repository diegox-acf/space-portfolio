import type { ReactNode } from 'react'
import { InkLink } from '../../ui/ink-link.tsx'

/** A home section with an id from contracts/routes.md and an optional link to its page. */
export function HomeSection({
  id,
  title,
  more,
  children,
}: {
  id: string
  title: string
  more?: { href: string; label: string }
  children: ReactNode
}) {
  return (
    <section id={id} className="home-section" aria-labelledby={`${id}-title`}>
      {/* Focusable from script: the hero's Launch moves focus here (hero-dom.md). */}
      <h2 id={`${id}-title`} className="section-label" tabIndex={-1}>
        {title}
      </h2>
      {children}
      {more ? (
        <p className="section-more">
          <InkLink href={more.href}>{more.label}</InkLink>
        </p>
      ) : null}
    </section>
  )
}

/** Short tiles in the 3-column grid (one column under 760 px). */
export function TileGrid({ children }: { children: ReactNode[] }) {
  return (
    <ul className="tile-grid">
      {children.map((child, i) => (
        <li key={i}>{child}</li>
      ))}
    </ul>
  )
}
