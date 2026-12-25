'use client'

// The failure notice (contracts/hero-dom.md › Failure notice; FR-024): shown over the plain page for
// the same address when the universe fails. Drawn as a toast (components.md › Toast) but it is an
// alert, it stays until "try again", and it sits in the page flow at the top, so it never covers the
// header (WCAG 2.4.11). The remembered choice is never changed.
import { usePathname, useRouter } from 'next/navigation'
import { retryUniverse } from '../plain/switch-view.ts'
import { useMode } from '../state/mode-store.ts'
import { isArrivable } from '../state/start-decision.ts'
import { Button } from './button.tsx'

export function FailureNotice({ places = [] }: { places?: readonly string[] }) {
  const pathname = usePathname()
  const failed = useMode((state) => state.universe === 'failed')
  const router = useRouter()
  if (!failed) return null

  const tryAgain = () =>
    void retryUniverse({
      navigate: (href) => router.push(href),
      arrivable: isArrivable(pathname, places),
    })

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
      <p className="failure-text">The universe stopped. You&rsquo;re in plain view.</p>
      <Button small onClick={tryAgain}>
        try again
      </Button>
    </div>
  )
}
