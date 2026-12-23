'use client'

// The hero's actions (contracts/hero-dom.md; FR-018; D-056, D-057): ▶ Launch, Continue flight
// (when a destination is remembered, FR-032), >_ Terminal and a small plain view link, in that
// keyboard order. Launch starts the warp into the System once the universe is ready (feature 003);
// until feature 05, Terminal opens the map page. None of them changes the remembered view.
import { useRouter } from 'next/navigation'
import { useSyncExternalStore, type MouseEvent } from 'react'
import { Button, ButtonLink } from '../../ui/button.tsx'
import { Spark } from '../../ui/spark.tsx'
import { readLast } from '../../state/journey-storage.ts'
import { journeyStore } from '../../state/journey-store.ts'
import { modeStore } from '../../state/mode-store.ts'
import { reducedMotion } from '../motion-preference.ts'
import { swapTo, switchToPlain } from '../switch-view.ts'

function launch() {
  // The warp (feature 003); reduced motion crossfades instead (motion.md › S1).
  if (modeStore().getState().universe === 'ready') {
    const journey = journeyStore().getState()
    // A second Launch during the warp ends it (contracts/flight-routes.md › During a warp).
    if (journey.phase === 'warping') window.dispatchEvent(new Event('sp:skip-warp'))
    else journey.launch({ crossfade: reducedMotion() })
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
 * rule 2). Until the universe is showing, it opens that destination's plain page instead (D-076).
 */
function continueTo(last: string, push: (href: string) => void) {
  if (modeStore().getState().universe === 'ready') {
    journeyStore().getState().continueFlight(last, { crossfade: true })
    return
  }
  void swapTo(last, push)
}

/** A plain left click: the others (new tab, new window) keep the link's own behaviour. */
const plainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey

export function HeroActions({ paths }: { paths: readonly string[] }) {
  const router = useRouter()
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
        <Button className="continue" onClick={() => continueTo(last, (href) => router.push(href))}>
          Continue flight
        </Button>
      )}
      <ButtonLink
        href="/system"
        onClick={(event) => {
          // S3 to the map page, the stand-in for the terminal (D-056); writes nothing.
          if (!plainClick(event)) return
          event.preventDefault()
          void swapTo('/system', (href) => router.push(href))
        }}
      >
        <svg viewBox="0 0 24 24" className="btn-icon" aria-hidden="true" focusable="false">
          <path
            d="m4 17 6-6-6-6M12 19h8"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Terminal
      </ButtonLink>
      <button type="button" className="hero-plain" onClick={() => void switchToPlain()}>
        plain view
      </button>
    </div>
  )
}
