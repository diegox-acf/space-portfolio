// The console is as high as what is visible of the page, so nothing hides behind a phone's keyboard
// (research R11). The layout still follows the window: a tablet's keyboard doesn't change it.
import { useLayoutEffect, useState, type RefObject } from 'react'
import { terminal } from '../../tokens/generated/terminal.ts'

/** Scales this close to 1 are rounding, not a pinch. */
const ZOOMED = 1.01

/** Keeps `element` over the visible part of the page, until the returned function is called. */
function follow(element: HTMLElement, view: VisualViewport, onHeight: (height: number) => void) {
  const place = () => {
    // Zoomed in, less is visible because it is larger: shrinking the console would undo that.
    if (view.scale > ZOOMED) return
    element.style.top = `${view.offsetTop}px`
    element.style.height = `${view.height}px`
    onHeight(view.height)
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

/** True when what is visible is too low for everything the console has. */
export function useVisibleHeight(element: RefObject<HTMLElement | null>): boolean {
  const [short, setShort] = useState(false)
  useLayoutEffect(() => {
    const view = window.visualViewport
    if (!element.current || !view) return
    return follow(element.current, view, (height) => setShort(height < terminal.size.short))
  }, [element])
  return short
}
