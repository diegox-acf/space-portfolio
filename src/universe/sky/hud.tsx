'use client'

// The sky's screen (feature 009, contracts/screen.md › The screen): the bar, the sky itself for the
// keyboard, the strip on the hill, and what is up tonight for screen readers. The picture behind it is
// drawn by index.ts.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { profile } from '../../../content/profile.ts'
import { TonightText } from '../../plain/sky/tonight-text.tsx'
import { useTerminalButton } from '../../plain/terminal-button.tsx'
import { useJourney } from '../../state/journey-store.ts'
import { hear } from '../../state/sound.ts'
import { terminalStore } from '../../state/terminal-store.ts'
import { MissionPatch } from '../../ui/mission-patch.tsx'
import { follow, placeDome } from '../observatory/way-in.ts'
import { MuteButton, muteByKey } from '../sound/mute-button.tsx'
import { keyOnSky, watchHand } from './look.ts'
import { useSky } from './store.ts'
import { SkyStrip } from './strip.tsx'
import './sky.css'

/** How scripts/check-size.ts finds this chunk in the build. */
export const SKY_SCREEN_MARKER = 'sp:sky-screen'

export interface SkyHudProps {
  /** "Diegox", the observatory, Esc. */
  onBack: () => void
  onPlain: () => void
}

export function SkyHud({ onBack, onPlain }: SkyHudProps) {
  const phase = useJourney((state) => state.phase)
  const tonight = useSky((state) => state.tonight)
  const terminal = useTerminalButton()
  const dome = useRef<HTMLSpanElement>(null)
  useEffect(() => follow((place) => placeDome(dome.current, place)), [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
      // The terminal closes first.
      if (terminalStore().getState().phase !== 'closed') return
      event.preventDefault()
      onBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onBack])

  // Also after a print-in, whose controls wait until it has ended.
  const area = useRef<HTMLDivElement>(null)
  useEffect(() => watchHand(area.current!, dome.current!), [])
  useEffect(() => {
    // Somebody who has already gone to the bar during the turn stays there.
    const hud = area.current?.parentElement
    if (phase === 'sky' && !hud?.contains(document.activeElement))
      area.current?.focus({ preventScroll: true })
  }, [phase])

  return createPortal(
    <div className="sky-hud" data-entry={SKY_SCREEN_MARKER} data-journey={phase}>
      <div className="flight-bar">
        <button type="button" className="flight-home" onClick={onBack}>
          <MissionPatch size="small" />
          <span className="flight-home-name">{profile.nickname}</span>
          <span className="sr-only">Observatory</span>
        </button>
        <div className="flight-tools">
          <button type="button" className="flight-tool" {...terminal}>
            <span aria-hidden="true">&gt;_</span>
            <span className="flight-word"> Terminal</span>
          </button>
          <button type="button" className="flight-tool flight-plain" onClick={onPlain}>
            plain view
          </button>
          <MuteButton shortcut />
        </div>
      </div>
      <div
        ref={area}
        id="sky-area"
        className="sky-area"
        tabIndex={0}
        role="group"
        aria-label="Tonight’s sky"
        aria-describedby="sky-help"
        onKeyDown={(event) => (muteByKey(event) || keyOnSky(event)) && event.preventDefault()}
      />
      <span id="sky-help" hidden>
        The arrow keys look around, and so do the buttons below. M mutes the sound. Escape leads
        back to the observatory.
      </span>
      <span
        ref={dome}
        className="sky-dome"
        aria-hidden="true"
        onClick={() => {
          hear('press')
          onBack()
        }}
      />
      {tonight && <SkyStrip tonight={tonight} />}
      {tonight && (
        <div className="sr-only">
          <TonightText tonight={tonight} />
        </div>
      )}
    </div>,
    document.body,
  )
}
