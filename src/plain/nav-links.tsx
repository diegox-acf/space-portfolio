'use client'

import { usePathname } from 'next/navigation'
import { InkLink } from '../ui/ink-link.tsx'

// D-042: five links on a laptop, Map only on a phone. "Projects" opens that home section (D-040).
const LINKS = [
  { href: '/#projects', label: 'Projects', laptopOnly: true, needs: 'projects' },
  { href: '/experience', label: 'Experience', laptopOnly: true, needs: 'experience' },
  { href: '/about', label: 'About', laptopOnly: true, needs: undefined },
  { href: '/contact', label: 'Contact', laptopOnly: true, needs: undefined },
  { href: '/system', label: 'Map', laptopOnly: false, needs: undefined },
] as const

/** Which content-backed links to show: a type with no entries loses its link (D-042). */
export type NavShow = { projects: boolean; experience: boolean }

/** The header's page links. The current page is known at build time, so it needs no script. */
export function NavLinks({ show }: { show: NavShow }) {
  const path = usePathname()
  return (
    <ul className="nav-links">
      {LINKS.filter((link) => !link.needs || show[link.needs]).map((link) => (
        <li key={link.href} className={link.laptopOnly ? 'hidden laptop:block' : undefined}>
          <InkLink href={link.href} className="nav-link" current={path === link.href}>
            {link.label}
          </InkLink>
        </li>
      ))}
    </ul>
  )
}
