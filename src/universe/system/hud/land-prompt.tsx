'use client'

// The land prompt (US2, contracts/flight-dom.md › Land prompt): the destination in range, with
// a "Land (E)" button on a laptop (E lands too) and the round Land button (bottom right) on a phone
// (D-083). Until feature 04, Land opens the destination's plain page (D-076, flight-routes rule 5).
import { useRef } from 'react'

/** A touch's own `click` arrives within this many milliseconds of its `pointerup`. */
const CLICK_AFTER_TOUCH = 600

export interface LandPromptProps {
  dest: { id: string; name: string } | null
  coarse: boolean
  onLand: (id: string) => void
}

export function LandPrompt({ dest, coarse, onLand }: LandPromptProps) {
  // A second finger never fires `click` (only the primary pointer does), so a touch lands on its
  // own `pointerup`; `click` stays for the keyboard, assistive tech and the mouse. The `click`
  // that follows a primary touch's `pointerup` is skipped, so it lands once.
  const touched = useRef(-Infinity)
  if (!dest) return null
  const id = dest.id
  return (
    <div className="land-prompt" data-dest={dest.id}>
      <span id="land-name" className="land-prompt-name">
        {dest.name}
      </span>
      {/* A phone's Land button sits in the corner, not after the name. */}
      {!coarse && ' · '}
      {coarse ? (
        <button
          type="button"
          className="land"
          aria-describedby="land-name"
          onPointerUp={(event) => {
            if (event.pointerType === 'mouse') return
            const box = event.currentTarget.getBoundingClientRect()
            const inside =
              event.clientX >= box.left &&
              event.clientX <= box.right &&
              event.clientY >= box.top &&
              event.clientY <= box.bottom
            if (!inside) return
            touched.current = event.timeStamp
            onLand(id)
          }}
          onClick={(event) => {
            if (event.timeStamp - touched.current < CLICK_AFTER_TOUCH) return
            onLand(id)
          }}
        >
          Land
        </button>
      ) : (
        <button
          type="button"
          className="land-key"
          aria-describedby="land-name"
          aria-keyshortcuts="E"
          onClick={() => onLand(id)}
        >
          Land (E)
        </button>
      )}
    </div>
  )
}
