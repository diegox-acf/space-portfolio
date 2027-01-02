'use client'

// "404 · lost in space" (feature 011, contracts/not-found.md › The scene): where a wrong address prints
// in, beside Planet 404, this box says what happened and offers the two ways on. Esc is the first of
// them once nothing else wants it.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { LOST } from '../../../lib/lost-found.ts'
import { journeyStore, useJourney } from '../../../state/journey-store.ts'
import { terminalStore } from '../../../state/terminal-store.ts'
import { announce } from '../../../ui/announcer.tsx'
import { Button } from '../../../ui/button.tsx'
import { flightRuntime } from '../runtime.ts'

const SAYS = '404, lost in space. Autopilot home, or Escape, flies back.'

export interface LostBoxProps {
  /** Nothing else is open, and nobody flies the ship. */
  open: boolean
  onPlain: () => void
  /** It went away with the focus in it. */
  onLeft: () => void
}

export function LostBox({ open, ...rest }: LostBoxProps) {
  // Said once, as the print-in ends; steering away on the way home brings back only the box.
  const phase = useJourney((state) => state.phase)
  const before = useRef(phase)
  useEffect(() => {
    const printed = before.current === 'printing' && phase === 'flying'
    before.current = phase
    if (printed && journeyStore().getState().outside === 'lost') announce(SAYS)
  }, [phase])
  return open ? <Box {...rest} /> : null
}

const flyHome = () => journeyStore().getState().flyHome()

function Box({ onPlain, onLeft }: Omit<LostBoxProps, 'open'>) {
  const box = useRef<HTMLElement>(null)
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

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (event.isComposing || event.repeat || terminalStore().getState().paused) return
      // The printed label goes first (hud.tsx).
      if (flightRuntime().label) return
      event.preventDefault()
      flyHome()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <section ref={box} className="lost-box" aria-labelledby="lost-title">
      <h2 id="lost-title">{LOST.title}</h2>
      <p>{LOST.text}</p>
      <div className="lost-ways">
        <Button variant="primary" onClick={flyHome}>
          Autopilot home
        </Button>
        <Button onClick={onPlain}>Plain view</Button>
      </div>
    </section>
  )
}
