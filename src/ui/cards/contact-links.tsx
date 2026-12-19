import type { Link } from '../../../content/schema.ts'
import { ContentLink } from './parts.tsx'

/** Every contact link; a placeholder address shows as text. */
export function ContactLinks({ links }: { links: readonly Link[] }) {
  return (
    <ul className="link-row">
      {links.map((link) => (
        <li key={link.label}>
          <ContentLink href={link.href}>{link.label}</ContentLink>
        </li>
      ))}
    </ul>
  )
}
