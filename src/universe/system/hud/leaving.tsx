'use client'

// "leaving the heliopause…" on the way through the edge to Planet 404 (feature 011, FR-004): the words,
// and nine dots that fill while the ship holds its course: four, a ring, four. The scene says each
// frame how far it is; React renders only when a dot fills. The lamp itself is never mentioned (FR-001).
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useJourney } from '../../../state/journey-store.ts'
import { announce } from '../../../ui/announcer.tsx'
import { DOTS } from '../../logic/heliopause.ts'
import { paintLeaving } from '../runtime.ts'

export const LEAVING = 'Leaving the heliopause'
/** The ring in the middle: 4 · 0 · 4. */
const ZERO = Math.floor(DOTS / 2)

export function Leaving() {
  /** How many dots are full; `through` when the edge has let go, null when nothing shows. */
  const [shown, setShown] = useState<number | 'through' | null>(null)
  useLayoutEffect(() => paintLeaving((view) => setShown(view && (view.dots ?? 'through'))), [])

  // Said once each time the ship gets through, by hand or by autopilot.
  const outside = useJourney((state) => state.outside)
  const before = useRef(outside)
  useEffect(() => {
    if (outside === 'through' && before.current === null) announce(LEAVING)
    before.current = outside
  }, [outside])

  if (shown === null) return null
  return (
    <p className="leaving" aria-hidden="true">
      leaving the heliopause…
      {shown !== 'through' && (
        <span className="leaving-dots">
          {Array.from({ length: DOTS }, (_, i) => (
            <i
              key={i}
              data-zero={i === ZERO ? '' : undefined}
              data-full={i < shown ? '' : undefined}
            />
          ))}
        </span>
      )}
    </p>
  )
}
