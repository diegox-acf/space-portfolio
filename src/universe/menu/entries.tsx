'use client'

// What the menu holds (contracts/menu.md › Entries; the order per screen is FR-003). The three screens
// share these; the camera's view and the sky's own come from there.
import Link from 'next/link'
import { useSyncExternalStore, type ReactNode } from 'react'
import { plainClick } from '../../lib/links.ts'
import { HAS_MOUSE } from '../../plain/cursor-preference.ts'
import { CursorSwitch } from '../../plain/cursor-switch.tsx'
import { MotionSwitch } from '../../plain/motion-switch.tsx'
import { useTerminalButton } from '../../plain/terminal-button.tsx'
import { MenuIcon, type MenuIconName } from './icon.tsx'
import { useCloseMenu } from './menu.tsx'

export function TerminalEntry() {
  const close = useCloseMenu()
  const { onClick, ...shared } = useTerminalButton()
  return (
    <button
      type="button"
      className="menu-row"
      {...shared}
      onClick={() => {
        close()
        onClick()
      }}
    >
      <MenuIcon name="terminal" />
      Terminal
    </button>
  )
}

export function PlainEntry({ onPlain }: { onPlain: () => void }) {
  const close = useCloseMenu()
  return (
    <button
      type="button"
      className="menu-row"
      onClick={() => {
        close()
        onPlain()
      }}
    >
      <MenuIcon name="plain" />
      Plain view
    </button>
  )
}

/** Another page of the site; a small one without an icon. */
export function LinkEntry({
  href,
  icon,
  children,
}: {
  href: string
  icon?: MenuIconName
  children: ReactNode
}) {
  const close = useCloseMenu()
  return (
    <Link
      href={href}
      prefetch={false}
      className={icon ? 'menu-row' : 'menu-small'}
      onClick={(event) => {
        // A new tab leaves everything here as it is.
        if (plainClick(event)) close()
      }}
    >
      {icon && <MenuIcon name={icon} />}
      {children}
    </Link>
  )
}

/** A switch of the site, with its icon in front of the words. */
export const SwitchRow = ({ icon, children }: { icon: MenuIconName; children: ReactNode }) => (
  <div className="menu-row menu-switch">
    <MenuIcon name={icon} />
    {children}
  </div>
)

const followMouse = (listener: () => void) => {
  const media = window.matchMedia(HAS_MOUSE)
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}
const hasMouse = () => window.matchMedia(HAS_MOUSE).matches

/** The plain footer's switches, last on every screen. */
export function SiteSwitches() {
  const mouse = useSyncExternalStore(followMouse, hasMouse, () => false)
  return (
    <>
      <SwitchRow icon="calm">
        <MotionSwitch />
      </SwitchRow>
      {mouse && (
        <SwitchRow icon="spark">
          <CursorSwitch />
        </SwitchRow>
      )}
    </>
  )
}
