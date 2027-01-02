'use client'

// The corner of the landing page (feature 013, FR-002): the speaker and the menu, where the flight's
// and the sky's bars have them too.
import { useEffect, useRef } from 'react'
import { switchToPlain } from '../../plain/switch-view.ts'
import { hear } from '../../state/sound.ts'
import { LinkEntry, PlainEntry, SiteSwitches, TerminalEntry } from '../menu/entries.tsx'
import { Menu, useMenu } from '../menu/menu.tsx'
import { buttonSeen } from '../sound/gate.ts'
import { MuteButton } from '../sound/mute-button.tsx'

const toPlain = () => void switchToPlain()

/**
 * On the landing page the sound follows this corner: out of view, silent (D-149). While the picture
 * turns to the sky or back, the sky's bar has the buttons and this is only their empty place: coming
 * after the turn, it would cut the sound for a moment.
 */
export function HeroCorner({ hidden = false }: { hidden?: boolean }) {
  const place = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const watch = new IntersectionObserver((entries) => buttonSeen(entries.at(-1)!.isIntersecting))
    watch.observe(place.current!)
    hear('arrived')
    return () => {
      watch.disconnect()
      buttonSeen(false)
    }
  }, [])
  return (
    <div ref={place} className="hero-corner">
      {hidden ? null : (
        <>
          <MuteButton />
          <HeroMenu />
        </>
      )}
    </div>
  )
}

function HeroMenu() {
  return (
    <Menu menu={useMenu()}>
      <TerminalEntry />
      <PlainEntry onPlain={toPlain} />
      <LinkEntry href="/contact" icon="mail">
        Contact
      </LinkEntry>
      <SiteSwitches />
      <div className="menu-links">
        <LinkEntry href="/system">Map</LinkEntry>
        <LinkEntry href="/colophon">Colophon</LinkEntry>
      </div>
    </Menu>
  )
}
