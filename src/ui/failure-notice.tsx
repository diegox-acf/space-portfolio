'use client'

// The failure notice (contracts/hero-dom.md › Failure notice; FR-024): shown over the plain page for
// the same address when the universe fails, or over the sky's page when only the sky does (feature 009,
// K14). Drawn as a toast (components.md › Toast) but it is an
// alert, it stays until "try again", and it sits in the page flow at the top, so it never covers the
// header (WCAG 2.4.11). The remembered choice is never changed.
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { focusHeading, retryUniverse } from '../plain/switch-view.ts'
import { modeStore, useMode } from '../state/mode-store.ts'
import { isArrivable, SKY } from '../state/start-decision.ts'
import { Button } from './button.tsx'

export function FailureNotice({ places = [] }: { places?: readonly string[] }) {
  const pathname = usePathname()
  const failed = useMode((state) => state.universe === 'failed')
  const router = useRouter()
  const noSky = useMode((state) => state.noSky)
  // It is about this attempt: another page forgets it.
  useEffect(() => {
    if (pathname !== SKY) modeStore().setState({ noSky: false })
  }, [pathname])
  // The sign that was pressed is gone with the landing page: the reader goes on at the heading.
  const skyMissing = noSky && pathname === SKY
  useEffect(() => {
    if (skyMissing && document.activeElement === document.body) focusHeading()
  }, [skyMissing])
  if (!failed && !skyMissing) return null

  const tryAgain = () => {
    if (!failed) {
      modeStore().getState().enter(SKY)
      // This button goes away.
      focusHeading()
    } else
      void retryUniverse({
        navigate: (href) => router.push(href),
        arrivable: isArrivable(pathname, places),
      })
  }

  return (
    <div role="alert" className="failure-notice">
      <svg viewBox="0 0 24 24" className="failure-icon" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <path
          d="M12 11v6M12 7.5h.01"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <p className="failure-text">
        {failed ? 'The universe stopped. You’re in plain view.' : 'The sky couldn’t be drawn.'}
      </p>
      <Button small onClick={tryAgain}>
        try again
      </Button>
    </div>
  )
}
