'use client'

// The loading screen around the name (contracts/hero-dom.md › Loading screen, FR-004 to FR-006).
// It shows while the universe is checking or loading, and leaves with the patch's stamp at T–00.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { modeStore, useMode, type ModeState, type UniverseStatus } from '../../state/mode-store.ts'
import { SEGMENTS, countdown, offerShown, segments } from '../../state/progress.ts'
import { motion } from '../../../tokens/generated/tokens.ts'
import { Button } from '../../ui/button.tsx'
import { MissionPatch } from '../../ui/mission-patch.tsx'
import { reducedMotion } from '../motion-preference.ts'

// The ring: 12 arcs around the patch, each 30° with a 4° gap, starting at the top.
const CENTER = 150
const RADIUS = 136
const ARCS = Array.from({ length: SEGMENTS }, (_, i) => {
  const point = (degrees: number) => {
    const angle = ((degrees - 90) * Math.PI) / 180
    return `${(CENTER + RADIUS * Math.cos(angle)).toFixed(2)} ${(CENTER + RADIUS * Math.sin(angle)).toFixed(2)}`
  }
  return `M ${point(i * 30 + 2)} A ${RADIUS} ${RADIUS} 0 0 1 ${point(i * 30 + 28)}`
})

const showing = (status: UniverseStatus) => status === 'checking' || status === 'loading'

/** The ring's inputs from the store: the first frame is the twelfth segment. */
const ringInput = (state: ModeState) => ({
  ...state.progress,
  firstFrame: state.universe === 'ready',
})

export function LoadingScreen() {
  const universe = useMode((state) => state.universe)
  // Primitives, so a streamed chunk re-renders only when a segment or the countdown changes.
  const lit = useMode((state) => segments(ringInput(state)))
  const text = useMode((state) => countdown(ringInput(state)))
  const active = showing(universe)
  // Whether focus was inside the screen, kept through the buttons' removal (no blur fires then).
  const hadFocus = useRef(false)
  const [previous, setPrevious] = useState(universe)
  const [stamping, setStamping] = useState(false)
  const [offer, setOffer] = useState(false)

  // Adjust state when the status changes (React's "storing information from previous renders").
  if (previous !== universe) {
    setPrevious(universe)
    // The stamp plays only when this screen was showing; reduced motion has no stamp (FR-016).
    setStamping(universe === 'ready' && showing(previous) && !reducedMotion())
    if (!showing(previous) && active) setOffer(false)
  }

  useEffect(() => {
    if (!active) return
    const began = Date.now()
    const id = setTimeout(() => {
      if (offerShown(Date.now() - began)) setOffer(true)
    }, motion.plainOffer)
    return () => clearTimeout(id)
  }, [active])

  // The buttons leave when loading ends or a plain pick is made; focus goes to the hero heading
  // instead of the page body (WCAG 2.4.3; contracts/hero-dom.md › Live region announcements).
  useLayoutEffect(() => {
    if (active || !hadFocus.current) return
    hadFocus.current = false
    const lost = !document.activeElement || document.activeElement === document.body
    if (lost) document.getElementById('hero-name')?.focus()
  }, [active])

  useEffect(() => {
    if (!stamping) return
    const id = setTimeout(() => setStamping(false), motion.duration.open)
    return () => clearTimeout(id)
  }, [stamping])

  if (!active && !stamping) return null
  const { pickPlain, continueInPlain } = modeStore().getState()

  return (
    <div
      className="loading"
      data-countdown={text}
      data-stamp={stamping ? '' : undefined}
      onFocus={() => {
        hadFocus.current = true
      }}
      onBlur={(event) => {
        // Focus moved somewhere else on purpose; a removed button has no related target.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node))
          hadFocus.current = false
      }}
    >
      <div
        className="loading-ring"
        role="progressbar"
        aria-label="Loading the universe"
        aria-valuemin={0}
        aria-valuemax={SEGMENTS}
        aria-valuenow={lit}
        aria-valuetext={`${text}, ${lit} of ${SEGMENTS} stages`}
      >
        <svg
          viewBox="0 0 300 300"
          className="loading-segments"
          aria-hidden="true"
          focusable="false"
        >
          {ARCS.map((d, i) => (
            <path key={d} d={d} className="loading-segment" data-lit={i < lit ? '' : undefined} />
          ))}
        </svg>
        <MissionPatch size="large" className="loading-patch" />
      </div>
      <p className="loading-countdown" aria-hidden="true">
        {text}
      </p>
      {/* The stamp plays alone: the buttons belong to loading (FR-006). */}
      {active && (
        <>
          <Button small className="loading-plain" onClick={pickPlain}>
            plain view
          </Button>
          <Button small className="loading-offer" hidden={!offer} onClick={continueInPlain}>
            continue in plain view
          </Button>
          <p className="sr-only" role="status">
            {offer ? 'Still loading. You can continue in plain view.' : ''}
          </p>
        </>
      )}
    </div>
  )
}
