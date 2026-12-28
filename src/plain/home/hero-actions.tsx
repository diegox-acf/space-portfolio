'use client'

// The hero's actions (contracts/hero-dom.md; FR-018; D-056, D-057): ▶ Launch, Continue flight
// (when a destination is remembered, FR-032), >_ Terminal and a small plain view link, in that
// keyboard order. Launch starts the warp into the System once the universe is ready (feature 003);
// Terminal opens the console over the hero (feature 005). None of them changes the remembered view.
import { useSyncExternalStore, type MouseEvent } from 'react'
import { Button } from '../../ui/button.tsx'
import { Spark } from '../../ui/spark.tsx'
import { readLast } from '../../state/journey-storage.ts'
import { journeyStore } from '../../state/journey-store.ts'
import { modeStore } from '../../state/mode-store.ts'
import { pointerStore } from '../../state/pointer-store.ts'
import { reducedMotion } from '../motion-preference.ts'
import { switchToPlain } from '../switch-view.ts'
import { TerminalButton } from '../terminal-button.tsx'

function launch({ detail }: MouseEvent) {
  // The warp (feature 003); reduced motion crossfades instead (motion.md › S1).
  if (modeStore().getState().universe === 'ready') {
    const journey = journeyStore().getState()
    // A second Launch during the warp ends it (contracts/flight-routes.md › During a warp).
    if (journey.phase === 'warping') window.dispatchEvent(new Event('sp:skip-warp'))
    else {
      const crossfade = reducedMotion()
      const { leave, tell } = pointerStore().getState()
      // Clicked, not pressed by a key: the visitor's rocket flies ahead and becomes the ship (D-132).
      if (!crossfade && detail > 0 && journey.phase === 'hero') tell({ lead: leave() })
      journey.launch({ crossfade })
    }
    return
  }
  // The universe isn't showing: Projects, the plain stand-in (D-056). With no projects that
  // section isn't rendered, so Launch still goes somewhere: the first section, About.
  const target = document.getElementById('projects') ?? document.getElementById('about')
  if (!target) return
  target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
  const heading = target.querySelector<HTMLElement>('h2')
  heading?.focus({ preventScroll: true })
}

/**
 * The last destination reached, if it still exists in `paths` (a stale one is dropped, FR-032).
 * Read after hydration (the server knows nothing of this device) and again whenever the journey
 * remembers a new one.
 */
function useLast(paths: readonly string[]): string | null {
  return useSyncExternalStore(
    (changed) =>
      journeyStore().subscribe((state, previous) => {
        if (state.last !== previous.last) changed()
      }),
    () => readLast(paths),
    () => null,
  )
}

/**
 * Continue flight: crossfades into the System and the autopilot flies to `last` (flight-routes
 * rule 2). The hero's actions only show once the universe is ready; the check is a guard.
 */
function continueTo(last: string) {
  if (modeStore().getState().universe !== 'ready') return
  journeyStore().getState().continueFlight(last)
}

export function HeroActions({ paths }: { paths: readonly string[] }) {
  const last = useLast(paths)
  return (
    <div className="hero-actions">
      <Button variant="primary" className="launch" onClick={launch}>
        <svg viewBox="0 0 24 24" className="btn-icon" aria-hidden="true" focusable="false">
          <path d="M6 4l14 8-14 8z" fill="currentColor" />
        </svg>
        Launch
        {/* B3: the ✦ orbits the button like a moon, on hover and focus (motion.md). */}
        <Spark className="launch-spark" />
      </Button>
      {last && (
        <Button className="continue" onClick={() => continueTo(last)}>
          Continue flight
        </Button>
      )}
      <TerminalButton />
      <button type="button" className="hero-plain" onClick={() => void switchToPlain()}>
        plain view
      </button>
    </div>
  )
}
