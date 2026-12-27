// The sheet stays above a phone's keyboard (feature 006, void-dom.md › The field). Browsers don't make
// the page shorter for a keyboard, only its visible part, so the sheet moves up by what is covered.
import { useLayoutEffect, type RefObject } from 'react'

/** Scales this close to 1 are rounding, not a pinch. */
const ZOOMED = 1.01
/** Less than this is a browser's bar on its way in or out, not a keyboard. */
const LEAST = 80

/** How much of the bottom of the page a keyboard covers, in pixels. */
export function covered(page: number, view: { height: number; offsetTop: number; scale: number }) {
  if (view.scale > ZOOMED) return 0
  const below = page - view.offsetTop - view.height
  return below > LEAST ? Math.round(below) : 0
}

/** Kept between the field and the paper's edge. */
const GAP = 8

/**
 * The whole form that is typed in, with its button and message, in view inside `paper`; when there
 * isn't room for all of it, the field. Only for a field: a button that moves away from under a press
 * would never be clicked.
 */
export function reveal(paper: HTMLElement | null) {
  const field = document.activeElement
  const form = field instanceof HTMLInputElement ? field.form : null
  if (!paper || !field || !form || !paper.contains(form)) return
  const room = paper.getBoundingClientRect()
  const below = form.getBoundingClientRect().bottom - room.bottom
  const by = Math.min(below, field.getBoundingClientRect().top - room.top - GAP)
  if (by > 0) paper.scrollTop += by
}

function follow(element: HTMLElement, view: VisualViewport, paper: () => HTMLElement | null) {
  let last = 0
  const place = () => {
    const now = covered(element.offsetParent?.clientHeight ?? window.innerHeight, view)
    if (now === last) return
    last = now
    element.style.setProperty('--keyboard', `${now}px`)
    element.toggleAttribute('data-keyboard', now > 0)
    if (now > 0) reveal(paper())
  }
  place()
  view.addEventListener('resize', place)
  // iPhones move the visible part instead of making the page smaller.
  view.addEventListener('scroll', place)
  return () => {
    view.removeEventListener('resize', place)
    view.removeEventListener('scroll', place)
  }
}

/** Sets `--keyboard` on `card`, and keeps the form that is typed in in view inside `scroll`. */
export function useKeyboard(
  card: RefObject<HTMLElement | null>,
  scroll: RefObject<HTMLElement | null>,
) {
  useLayoutEffect(() => {
    const view = window.visualViewport
    if (card.current && view) return follow(card.current, view, () => scroll.current)
  }, [card, scroll])
}
