'use client'

// The hero's actions (contracts/hero-dom.md; FR-018; D-056, D-057): ▶ Launch, >_ Terminal and a
// small plain view link, in that keyboard order. Until features 03 and 05, Launch scrolls to the
// Projects section and Terminal opens the map page; neither changes the remembered view.
import { useRouter } from 'next/navigation'
import type { MouseEvent } from 'react'
import { Button, ButtonLink } from '../../ui/button.tsx'
import { Spark } from '../../ui/spark.tsx'
import { reducedMotion } from '../motion-preference.ts'
import { swapTo, switchToPlain } from '../switch-view.ts'

function launch() {
  // Projects, the stand-in for the warp (D-056). With no projects that section isn't rendered, so
  // Launch still goes somewhere: the first section, About.
  const target = document.getElementById('projects') ?? document.getElementById('about')
  if (!target) return
  target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
  const heading = target.querySelector<HTMLElement>('h2')
  heading?.focus({ preventScroll: true })
}

/** A plain left click: the others (new tab, new window) keep the link's own behaviour. */
const plainClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey

export function HeroActions() {
  const router = useRouter()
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
