// Which pointer stands for the mouse, and what is under its nose (data-model.md › Pointer look). One
// function decides, so there is always exactly one (FR-006, SC-002).

/** `system`: the browser's own pointer shows, and nothing is drawn. */
export type Look = 'system' | 'rocket' | 'mark' | 'none'
/** `sky` is the flight area; `page` is anything else, cards and panels too. */
export type Under = 'text' | 'browser' | 'control' | 'sky' | 'hero' | 'page'

export interface LookState {
  /** The page or the universe is still loading: a rocket couldn't follow the mouse (FR-007). */
  loading: boolean
  /** A mouse or pen moved over the window, and was the last thing to touch it. */
  inside: boolean
  /** A dialog lies above the rocket's layer (browsers without popovers). */
  covered: boolean
  /** The rocket left with the launch, and the mouse hasn't moved since (D-132). */
  left: boolean
  /** The visitor's ship is in sight. */
  ship: boolean
  /** The reticle shows. */
  reticle: boolean
  /** Level with the flight bar's buttons, so the gaps between them count as the bar (D-131), or
   *  over the land prompt or the black hole's warning. */
  level: boolean
  under: Under
}

/**
 * The first rule that applies wins. Switched off, forced colours, more contrast: this code doesn't run
 * (rule 1).
 */
export function lookFor(state: LookState): Look {
  const { loading, inside, covered, left, ship, reticle, level, under } = state
  if (loading || !inside) return 'system'
  if (under === 'text' || under === 'browser' || covered) return 'system'
  if (left) return 'none'
  if (under !== 'sky') return 'rocket'
  if (reticle) return 'none'
  return ship && !level ? 'mark' : 'rocket'
}

const ROLES = ['button', 'link', 'tab', 'switch', 'checkbox', 'radio', 'menuitem', 'option']
/** The observatory too: a mouse's way to the sky, beside the sign's link (D-169). */
const PRESSED = `a[href],button,summary,label,input,.sky-dome,${ROLES.map((r) => `[role=${r}]`).join()}`
/** These draw their own pointer, or are pages of their own. */
const BROWSER = 'select,iframe,video[controls],audio[controls]'
/** Inputs that are pressed, not typed in. */
const BUTTONS = /^(button|submit|reset|checkbox|radio|image|file|color|range)$/

const isText = (element: Element) =>
  element instanceof HTMLInputElement
    ? !BUTTONS.test(element.type)
    : element.matches('textarea,[contenteditable]:not([contenteditable=false])')

function available(control: Element): boolean {
  const field = control instanceof HTMLLabelElement ? control.control : null
  return !(field ?? control).matches(':disabled,[aria-disabled=true]')
}

/** What the nose is over. Reads no layout, so it can run in a mouse movement (FR-022). */
export function underOf(element: Element | null): Under {
  if (!element) return 'page'
  if (element.closest(BROWSER)) return 'browser'
  if (isText(element) || element.closest('[contenteditable]:not([contenteditable=false])'))
    return 'text'
  const control = element.closest(PRESSED)
  if (control && available(control)) return 'control'
  if (element.closest('#flight-area')) return 'sky'
  // Between the hero's words the mouse is over its scene, which lies outside it.
  return element.closest('.hero, .universe-scene') ? 'hero' : 'page'
}

/** Where an element's own scrollbars start, in client px; the browser draws its pointer from there on. */
export interface Bars {
  right: number
  bottom: number
}

/**
 * Measures an element that scrolls, or gives null. Called when the nose reaches another element and
 * when the page may have changed, never for each movement (FR-022).
 */
export function barsOf(element: Element | null): Bars | null {
  if (!element) return null
  if (element === document.documentElement)
    return { right: element.clientWidth, bottom: element.clientHeight }
  const style = getComputedStyle(element)
  if (!/auto|scroll/.test(style.overflowX + style.overflowY)) return null
  const box = element.getBoundingClientRect()
  const right = box.left + element.clientLeft + element.clientWidth
  const bottom = box.top + element.clientTop + element.clientHeight
  // Its border is not a scrollbar.
  const hasBar = (end: number, edge: number, border: string) => end - parseFloat(border) - edge > 1
  return {
    right: hasBar(box.right, right, style.borderRightWidth) ? right : Infinity,
    bottom: hasBar(box.bottom, bottom, style.borderBottomWidth) ? bottom : Infinity,
  }
}

export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

/**
 * What lies over the sky without taking the mouse from it: the space between the flight bar's Autopilot
 * button and the ones beside it, and the land prompt and the black hole's warning, through whose words
 * a visitor can steer. The wide space before Autopilot is outside, so it is sky. Measured when the
 * window or the flight changes, never for a movement of the mouse (FR-022).
 */
export function barBoxes(): Box[] {
  const bar: Box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
  for (const button of document.querySelectorAll('.flight-bar > button:not(.flight-home)')) {
    const { left, top, right, bottom, width } = button.getBoundingClientRect()
    if (width === 0) continue
    bar.left = Math.min(bar.left, left)
    bar.top = Math.min(bar.top, top)
    bar.right = Math.max(bar.right, right)
    bar.bottom = Math.max(bar.bottom, bottom)
  }
  const words = [...document.querySelectorAll('.land-prompt, .void-warning')]
  return [bar, ...words.map((element) => element.getBoundingClientRect())].filter(
    ({ left, right }) => left < right,
  )
}

export const within = (boxes: readonly Box[], x: number, y: number): boolean =>
  boxes.some(({ left, top, right, bottom }) => x >= left && x <= right && y >= top && y <= bottom)
