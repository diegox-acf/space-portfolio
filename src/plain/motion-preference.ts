import { MOTION_KEY } from './boot-script.ts'

// data-model.md › Reduced-motion choice. Storage can be blocked (private modes, strict settings):
// every access is guarded, and the choice then lasts for the current page only.
type MotionChoice = 'system' | 'reduce'

const CHANGE = 'sp:motion-change'

function storage(): Storage | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

/** The saved choice; nothing saved (or no storage) means "follow my system". */
export function readMotion(): MotionChoice {
  try {
    return storage()?.getItem(MOTION_KEY) === 'reduce' ? 'reduce' : 'system'
  } catch {
    return 'system'
  }
}

/** Remember the choice on this device, if storage allows it. */
export function saveMotion(choice: MotionChoice): void {
  try {
    if (choice === 'reduce') storage()?.setItem(MOTION_KEY, 'reduce')
    else storage()?.removeItem(MOTION_KEY)
  } catch {
    // Blocked storage: the choice still applies to this page.
  }
}

/** Apply the choice to this page at once: `data-motion="reduce"` turns on the `calm` variant. */
export function applyMotion(choice: MotionChoice): void {
  const root = document.documentElement
  if (choice === 'reduce') root.dataset.motion = 'reduce'
  else root.removeAttribute('data-motion')
  window.dispatchEvent(new Event(CHANGE))
}

/** The choice now in force on this page (the boot script applied the saved one before paint). */
export function currentMotion(): MotionChoice {
  return document.documentElement.dataset.motion === 'reduce' ? 'reduce' : 'system'
}

/** Listen for changes made by any switch on the page. */
export function onMotionChange(listener: () => void): () => void {
  window.addEventListener(CHANGE, listener)
  return () => window.removeEventListener(CHANGE, listener)
}

const REDUCE = '(prefers-reduced-motion: reduce)'
let systemQuery: MediaQueryList | null | undefined

/** Whether motion is reduced right now: the site's switch, or the system setting (FR-016). The
 *  media query is made once: the flight asks every frame. */
export function reducedMotion(): boolean {
  if (currentMotion() === 'reduce') return true
  if (systemQuery === undefined)
    systemQuery = typeof window.matchMedia === 'function' ? window.matchMedia(REDUCE) : null
  return systemQuery?.matches ?? false
}

/** Calls `listener` when reduced motion changes: the device setting or the site's switch. */
export function onReducedMotionChange(listener: () => void): () => void {
  const media = window.matchMedia(REDUCE)
  media.addEventListener('change', listener)
  const stop = onMotionChange(listener)
  return () => {
    media.removeEventListener('change', listener)
    stop()
  }
}
