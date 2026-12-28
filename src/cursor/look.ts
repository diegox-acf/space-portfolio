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
  under: Under
}

/** The first rule that applies wins. Switched off, forced colours: this code doesn't run (rule 1). */
export function lookFor({ loading, inside, covered, under }: LookState): Look {
  if (loading || !inside) return 'system'
  if (under === 'text' || under === 'browser' || covered) return 'system'
  return 'rocket'
}

const ROLES = ['button', 'link', 'tab', 'switch', 'checkbox', 'radio', 'menuitem', 'option']
const PRESSED = `a[href],button,summary,label,input,${ROLES.map((r) => `[role=${r}]`).join()}`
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
  return element.closest('.hero') ? 'hero' : 'page'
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
