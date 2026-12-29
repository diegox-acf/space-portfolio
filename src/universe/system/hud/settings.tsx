'use client'

// Settings (feature 008, contracts/launch.md › Settings; D-133): the footer's two switches and the
// sound's (feature 010), for a visitor who is flying. A cream panel in the autopilot's place, only where there is a mouse.
import { useEffect, useRef } from 'react'
import { CursorSwitch } from '../../../plain/cursor-switch.tsx'
import { MotionSwitch } from '../../../plain/motion-switch.tsx'
import { SoundSwitch } from '../../sound/sound-switch.tsx'

export interface SettingsProps {
  /** A card is open and has the keyboard: the mouse alone uses the panel. */
  besideCard: boolean
  onClose: () => void
}

export function Settings({ besideCard, onClose }: SettingsProps) {
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!besideCard) panel.current?.querySelector('input')?.focus({ preventScroll: true })
  }, [besideCard])

  // Before everything else that hears Esc: the panel closes first, and only the next one takes off.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return
      event.preventDefault()
      onClose()
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true })
  }, [onClose])

  const stop = besideCard ? -1 : undefined
  return (
    <section
      ref={panel}
      id="flight-settings"
      className="flight-settings"
      aria-labelledby="flight-settings-title"
      onMouseDown={(event) => {
        if (besideCard) event.preventDefault()
      }}
    >
      <h2 id="flight-settings-title">Settings</h2>
      <CursorSwitch tabIndex={stop} />
      <MotionSwitch tabIndex={stop} />
      <SoundSwitch tabIndex={stop} />
    </section>
  )
}
