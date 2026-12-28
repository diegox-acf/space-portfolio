import { profile } from '../../content/index.ts'
import { InkLink } from '../ui/ink-link.tsx'
import { CursorSwitch } from './cursor-switch.tsx'
import { MotionSwitch } from './motion-switch.tsx'

/** The footer: contact, map and colophon links, and the switches (US2; feature 008). */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <nav aria-label="Footer">
        <ul className="nav-links">
          <li>
            <InkLink href="/contact" className="nav-link">
              Contact
            </InkLink>
          </li>
          <li>
            <InkLink href="/system" className="nav-link">
              Map
            </InkLink>
          </li>
          <li>
            <InkLink href="/colophon" className="nav-link">
              Colophon
            </InkLink>
          </li>
        </ul>
      </nav>
      <div className="footer-switches">
        <MotionSwitch />
        <CursorSwitch />
      </div>
      <p className="footer-note">
        {profile.fullName} · {profile.nickname}
      </p>
    </footer>
  )
}
