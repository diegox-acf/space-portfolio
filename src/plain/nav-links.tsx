'use client'

import { usePathname } from 'next/navigation'
import { InkLink } from '../ui/ink-link.tsx'

// D-042: five links on a laptop, Map only on a phone. "Projects" opens that home section (D-040).
const LINKS = [
  { href: '/#projects', label: 'Projects', laptopOnly: true },
  { href: '/experience', label: 'Experience', laptopOnly: true },
  { href: '/about', label: 'About', laptopOnly: true },
  { href: '/contact', label: 'Contact', laptopOnly: true },
  { href: '/system', label: 'Map', laptopOnly: false },
] as const

/** The header's page links. The current page is known at build time, so it needs no script. */
export function NavLinks({ hasProjects }: { hasProjects: boolean }) {
  const path = usePathname()
  return (
    <ul className="nav-links">
      {LINKS.filter((link) => hasProjects || link.label !== 'Projects').map((link) => (
        <li key={link.href} className={link.laptopOnly ? 'hidden laptop:block' : undefined}>
          <InkLink href={link.href} className="nav-link" current={path === link.href}>
            {link.label}
          </InkLink>
        </li>
      ))}
    </ul>
  )
}
