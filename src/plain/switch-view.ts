// Switching views (contracts/view-switching.md; hero-dom.md › Live region announcements): each
// switch plays S3, is announced, and moves focus to the new view's h1. One switch runs at a time:
// a click while S3 plays is ignored.
import { modeStore } from '../state/mode-store.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import { announce } from '../ui/announcer.tsx'
import { s3Swap } from '../ui/s3-swap.ts'
import { reducedMotion } from './motion-preference.ts'

let running = false

/** Runs one switch; a call while another runs does nothing. Focus moves even if it fails. */
async function once(run: () => Promise<void>) {
  if (running) return
  running = true
  try {
    await run()
  } catch {
    // A failed change leaves the page usable: the poster is back, so focus its h1 and say nothing.
    focusHeading()
  } finally {
    running = false
  }
}

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

/**
 * Waits until the address is `path` and its page has rendered its h1, for at most two S3 lengths.
 * Timers, not animation frames, so a hidden tab doesn't hold the old poster off screen.
 */
async function arrived(path: string) {
  const deadline = performance.now() + motion.duration.scene * 2
  while (performance.now() < deadline) {
    if (window.location.pathname === path && document.querySelector('main h1')) return
    await tick()
  }
}

/** Focus on the page's h1 (the hero's on the home page), focusable without joining the tab order. */
export function focusHeading(heading = document.querySelector<HTMLElement>('main h1')) {
  if (!heading) return
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1')
  heading.focus()
}

/**
 * "plain view" (remembered) or "continue in plain view" (`thisVisit`, D-058): stops the universe
 * and shows the plain page for the same address.
 */
export function switchToPlain({ thisVisit = false }: { thisVisit?: boolean } = {}) {
  return once(() => {
    const { pickPlain, continueInPlain } = modeStore().getState()
    return s3Swap(() => (thisVisit ? continueInPlain() : pickPlain()), {
      reduced: reducedMotion(),
      onChanged: () => {
        announce('Plain view on')
        focusHeading()
      },
    })
  })
}

/** "Enter the universe": remembered; from another page it opens the hero on `/` first. */
export function switchToUniverse({ navigate }: { navigate?: (href: string) => void } = {}) {
  return once(() =>
    s3Swap(
      async () => {
        modeStore().getState().enter()
        if (window.location.pathname !== '/' && navigate) {
          navigate('/')
          await arrived('/')
        }
      },
      {
        reduced: reducedMotion(),
        onChanged: () => {
          announce('Universe on')
          focusHeading(document.getElementById('hero-name'))
        },
      },
    ),
  )
}

/** A page change with S3 that writes nothing (/dev/null, a link in a card). */
export function swapTo(href: string, navigate: (href: string) => void) {
  return once(() =>
    s3Swap(
      async () => {
        navigate(href)
        await arrived(new URL(href, window.location.href).pathname)
      },
      { reduced: reducedMotion() },
    ),
  )
}

/**
 * "try again" on the failure notice (hero-dom.md › Failure notice): clears the failure and runs the
 * loading screen again. The loading screen lives in the home page's hero, so from another page it
 * opens `/` first. Focus goes to the hero h1, which also brings the loading screen into view.
 * On a place's own page (`arrivable`) it tries that address again, with the page still there.
 */
export function retryUniverse({
  navigate,
  arrivable = false,
}: { navigate?: (href: string) => void; arrivable?: boolean } = {}) {
  return once(async () => {
    if (arrivable) {
      modeStore().getState().tryAgain(window.location.pathname)
      focusHeading()
      return
    }
    modeStore().getState().tryAgain()
    if (window.location.pathname !== '/' && navigate) {
      navigate('/')
      await arrived('/')
    }
    focusHeading(document.getElementById('hero-name'))
  })
}

/** Test helper: forget a switch left running by a test that stopped mid-swap. */
export function resetSwitching(): void {
  running = false
}
