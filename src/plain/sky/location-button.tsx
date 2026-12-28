'use client'

// "use my location" (feature 009, contracts/screen.md), in the sky's strip and on its page. Only a press
// asks the browser; the answer and what it changes come from src/sky/exact.ts.
import { useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { askLocation, canAskLocation } from '../../sky/ask-location.ts'
import { exactStore, YOUR_LOCATION } from '../../sky/exact.ts'
import type { Place } from '../../sky/place.ts'
import { noLocation, titleOf } from '../../sky/words.ts'

/** Shown only after the page has worked out the sky, so never in the HTML the build writes. */
export function LocationButton({ place }: { place: Place }) {
  const { asking, no, spot } = useStore(exactStore)
  // The answer belongs to the press: whoever comes back to the sky or the page doesn't see it again.
  const [pressed, setPressed] = useState(false)
  const note = useRef<HTMLParagraphElement>(null)
  const refusal = pressed && no
  useEffect(() => {
    // At 400 % zoom the sky's strip scrolls inside itself, and this would be below its edge.
    if (refusal) note.current?.scrollIntoView({ block: 'nearest' })
  }, [refusal])
  if (!canAskLocation()) return null

  const words = refusal
    ? noLocation(refusal, place)
    : pressed && !asking && spot && titleOf({ name: YOUR_LOCATION })
  return (
    <>
      <button
        type="button"
        className="location-button"
        aria-busy={asking || undefined}
        onClick={() => {
          setPressed(true)
          void askLocation()
        }}
      >
        {asking ? 'waiting for your browser' : 'use my location'}
      </button>
      {/* The caption shows that it was allowed; a screen reader hears it here. */}
      <p ref={note} role="status" className={refusal ? 'location-note' : 'sr-only'}>
        {words}
      </p>
    </>
  )
}
