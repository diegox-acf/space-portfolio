import Link from 'next/link'
import { profile, projects, roles } from '../../content/index.ts'
import { MissionPatch } from '../ui/mission-patch.tsx'
import { EnterUniverse } from './enter-universe.tsx'
import { NavLinks } from './nav-links.tsx'
import { TerminalButton } from './terminal-button.tsx'

/** The plain view header (docs/design/components.md › Plain view layout). */
export function SiteHeader({ places }: { places: readonly string[] }) {
  return (
    <header className="site-header">
      <nav aria-label="Main" className="site-nav">
        <Link href="/" prefetch={false} className="home-link">
          <MissionPatch size="small" />
          <span>{profile.nickname}</span>
        </Link>
        <NavLinks show={{ projects: projects.length > 0, experience: roles.length > 0 }} />
        <TerminalButton inHeader />
        <EnterUniverse places={places} />
      </nav>
    </header>
  )
}
