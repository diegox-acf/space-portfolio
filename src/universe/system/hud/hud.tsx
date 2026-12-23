'use client'

// The flight HUD shell (US1, contracts/flight-dom.md): outside the hidden layer, rendered only
// while the System shows. The flight area takes focus and presses; the bar holds the Observatory
// button, Terminal and plain view. The Autopilot and Camera buttons arrive with US2 and US3. State
// attributes come from the journey store's subscription, never per frame.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { profile } from '../../../../content/index.ts'
import { useJourney } from '../../../state/journey-store.ts'
import { MissionPatch } from '../../../ui/mission-patch.tsx'

export interface HudActions {
  onObservatory: () => void
  onTerminal: () => void
  onPlain: () => void
}

const COARSE = '(pointer: coarse)'

function subscribeCoarse(listener: () => void) {
  const media = window.matchMedia(COARSE)
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}
const isCoarse = () => window.matchMedia(COARSE).matches

export const HELP = {
  fine: 'W A S D or the arrow keys fly, Shift boosts, F opens the autopilot, E lands, C changes the camera.',
  coarse: 'Hold a finger on the sky to steer.',
} as const

export function SystemHud({ onObservatory, onTerminal, onPlain }: HudActions) {
  const phase = useJourney((state) => state.phase)
  const camera = useJourney((state) => state.camera)
  const autopilot = useJourney((state) => state.autopilot)
  const inRange = useJourney((state) => state.inRange)
  const coarse = useSyncExternalStore(subscribeCoarse, isCoarse, () => false)
  const area = useRef<HTMLDivElement>(null)
  const previous = useRef(phase)

  // After the warp's reveal, and after unparking, focus moves to the flight area.
  useEffect(() => {
    const before = previous.current
    previous.current = phase
    const arrived = phase === 'flying' && (before === 'warping' || before === 'parked')
    if (arrived) area.current?.focus({ preventScroll: true })
  }, [phase])

  return createPortal(
    <div
      className="flight-hud"
      // Parked (Land, Terminal, another page): the plain page shows and takes the presses.
      hidden={phase === 'parked'}
      data-journey={phase}
      data-camera={camera}
      data-autopilot={autopilot.open ? 'open' : 'closed'}
      data-target={autopilot.target ?? undefined}
      data-in-range={inRange ?? undefined}
      data-pointer={coarse ? 'coarse' : 'fine'}
    >
      <div
        ref={area}
        id="flight-area"
        className="flight-area"
        tabIndex={0}
        role="group"
        aria-label="Flight"
        aria-describedby="flight-help"
        onPointerDown={() => area.current?.focus({ preventScroll: true })}
      />
      <p id="flight-help" className="sr-only">
        {coarse ? HELP.coarse : HELP.fine}
      </p>
      <div className="flight-bar">
        <button type="button" className="flight-home" onClick={onObservatory}>
          <MissionPatch size="small" />
          {/* The visible name is part of the button's name (WCAG 2.5.3): "Diegox Observatory" on a
              laptop, "Observatory" on a phone, where only the patch shows. */}
          <span className="flight-home-name">{profile.nickname}</span>
          <span className="sr-only">Observatory</span>
        </button>
        <div className="flight-tools">
          <button type="button" className="flight-tool" onClick={onTerminal}>
            <span aria-hidden="true">&gt;_</span> Terminal
          </button>
          <button type="button" className="flight-tool flight-plain" onClick={onPlain}>
            plain view
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
