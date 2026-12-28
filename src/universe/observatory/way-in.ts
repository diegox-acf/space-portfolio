// Between the 3D observatory and the HTML that belongs to it (feature 009): the sign and its line, and
// the area that can be pressed, here and in the sky. The scene writes where things are each frame, and
// reads whether somebody points at them.
import type { Point } from '../sky/lens.ts'
import type { LayoutName } from './layout.ts'

export interface WayInPlace {
  layout: LayoutName
  width: number
  height: number
  /** The telescope's lens at rest, where the sign has its place, and now, where the line ends. */
  rest: Point
  lens: Point
  /** The telescope's foot in the dome, and the dome's width. */
  foot: Point
  dome: number
  /** How much of the sign shows, 0 to 1. */
  sign: number
}

type Follower = (place: WayInPlace) => void
const followers = new Set<Follower>()
let last: WayInPlace | null = null

export const wayIn = {
  /** The observatory lights up, and its telescope breathes. */
  pointed: false,
  /** The scene draws again, also when it holds still. */
  wake: () => {},
  /**
   * For the sky's own files: the announcer and the visitor's reduced motion. Handed over by the scene,
   * because an import from there makes the build cut every page's first files differently (SC-006).
   */
  say: (() => {}) as (message: string) => void,
  calm: () => false,
}

export function pointAt(pointed: boolean) {
  if (wayIn.pointed === pointed) return
  wayIn.pointed = pointed
  wayIn.wake()
}

export function follow(follower: Follower): () => void {
  followers.add(follower)
  if (last) follower(last)
  return () => void followers.delete(follower)
}

/** The same object each frame: its numbers change inside it. */
export function placeWayIn(place: WayInPlace) {
  last = place
  for (const follower of followers) follower(place)
}

/** Places the pressable area over the observatory. */
export function placeDome(element: HTMLElement | null, { foot, dome }: WayInPlace) {
  if (!element) return
  const [w, h] = [Math.round(dome * 1.24), Math.round(dome * 1.75)]
  const size = `${w} ${h}`
  if (element.dataset.size !== size) {
    element.dataset.size = size
    element.style.width = `${w}px`
    element.style.height = `${h}px`
  }
  const translate = `${Math.round(foot.x - dome * 0.62)}px ${Math.round(foot.y - dome * 1.05)}px`
  if (element.style.translate !== translate) element.style.translate = translate
}
