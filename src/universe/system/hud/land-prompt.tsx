'use client'

// The land prompt (US2, contracts/flight-dom.md › Land prompt): the destination in range, with
// a "Land (E)" button on a laptop (E lands too) and the round Land button (bottom right) on a phone
// (D-083). Either way starts the landing. Near an edge of its area it offers the warp to the other
// one instead (feature 006, trip.md › Prompts).
import { useLayoutEffect, useRef } from 'react'
import type { Offer } from '../../../state/journey-store.ts'

/** A touch's own `click` arrives within this many milliseconds of its `pointerup`. */
const CLICK_AFTER_TOUCH = 600

const WARP = {
  far: { name: 'The black hole', key: 'Warp (E)' },
  home: { name: 'The solar system', key: 'Warp home (E)' },
} as const

export interface LandPromptProps {
  dest: { id: string; name: string } | null
  offer: Offer | null
  coarse: boolean
  onLand: (id: string) => void
  onWarp: () => void
  /** It went away with the focus in it: out of range, or turned back at the edge. */
  onLeft: () => void
}

export function LandPrompt(props: LandPromptProps) {
  return props.dest || props.offer ? <Prompt {...props} /> : null
}

function Prompt({ dest, offer, coarse, onLand, onWarp, onLeft }: LandPromptProps) {
  const box = useRef<HTMLDivElement>(null)
  const left = useRef(onLeft)
  useLayoutEffect(() => {
    left.current = onLeft
  }, [onLeft])
  useLayoutEffect(() => {
    const element = box.current
    // Runs before the element leaves the page, while the focus is still in it.
    return () => {
      if (element?.contains(document.activeElement)) left.current()
    }
  }, [])
  // A second finger never fires `click` (only the primary pointer does), so a touch lands on its
  // own `pointerup`; `click` stays for the keyboard, assistive tech and the mouse. The `click`
  // that follows a primary touch's `pointerup` is skipped, so it lands once.
  const touched = useRef(-Infinity)
  const go = () => (dest ? onLand(dest.id) : onWarp())
  const warp = offer && WARP[offer]
  return (
    <div
      ref={box}
      className="land-prompt"
      data-dest={dest?.id}
      data-offer={dest ? undefined : (offer ?? undefined)}
    >
      <span id="land-name" className="land-prompt-name">
        {dest ? dest.name : warp?.name}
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
            go()
          }}
          onClick={(event) => {
            if (event.timeStamp - touched.current < CLICK_AFTER_TOUCH) return
            go()
          }}
        >
          {dest ? 'Land' : 'Warp'}
        </button>
      ) : (
        <button
          type="button"
          className="land-key"
          aria-describedby="land-name"
          aria-keyshortcuts="E"
          onClick={go}
        >
          {dest ? 'Land (E)' : warp?.key}
        </button>
      )}
    </div>
  )
}
