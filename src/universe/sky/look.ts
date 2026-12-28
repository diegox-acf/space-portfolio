// Looking around (feature 009, contracts/screen.md › The screen): what a hand, a key and a button do to
// the view, and what a screen reader hears of it. The scene and the controls share one view.
import { skyMotion } from '../../../tokens/generated/sky.ts'
import { heightOf, sideOf } from '../../sky/words.ts'
import { journeyStore } from '../../state/journey-store.ts'
import { wayIn } from '../observatory/way-in.ts'
import { createLens, type Point } from './lens.ts'
import { skyStore, type Lines } from './store.ts'
import { createView } from './view.ts'

/** A press that moves less than this is a press, in px. */
const SLOP = 6
const STEP = { across: 30, up: 20 }
const { glide, namesRest, step: STEP_TIME } = skyMotion

export const sight = {
  view: createView(),
  lens: createLens(),
  /** Where a mouse rests on the sky. */
  mouse: null as Point | null,
  /** The controls that show the direction; called when the picture has been drawn. */
  drawn: null as (() => void) | null,
}
const { view, lens } = sight

/** "Facing south-east, looking halfway up" */
export const facing = (az: number, alt: number) => `Facing ${sideOf(az)}, looking ${heightOf(alt)}`
export const facingNow = () => {
  const { turn, up } = view.target()
  return facing(view.front + turn, lens.opening() + up)
}
/** Tells the controls, and a screen reader when `aloud`. */
export function tellFacing(aloud: boolean) {
  const words = facingNow()
  if (skyStore().getState().facing !== words) skyStore().setState({ facing: words })
  if (aloud) wayIn.say(words)
}

let fading: ReturnType<typeof setTimeout> | undefined
/** Something changed. Held still, the picture needs a frame now, and one when the names go. */
function wake() {
  wayIn.wake()
  if (!wayIn.calm()) return
  clearTimeout(fading)
  fading = setTimeout(() => {
    view.rested()
    wayIn.wake()
  }, namesRest)
}
export const inTheSky = () => journeyStore().getState().phase === 'sky'

export function stepView(across: -1 | 0 | 1, up: -1 | 0 | 1) {
  if (!inTheSky()) return
  const went = view.step(across * STEP.across, up * STEP.up, wayIn.calm())
  if (went === 'top') wayIn.say('This is the top of the sky')
  else tellFacing(true)
  wake()
}

const KEYS: Record<string, readonly [-1 | 0 | 1, -1 | 0 | 1]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
}
let steppedAt = 0
/** An arrow key on the sky; true when it was one. A held key waits as long as a step slides. */
export function keyOnSky(event: {
  key: string
  timeStamp: number
  repeat: boolean
  altKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
}): boolean {
  const way = KEYS[event.key]
  if (!way || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false
  if (!event.repeat || event.timeStamp - steppedAt >= STEP_TIME) {
    steppedAt = event.timeStamp
    stepView(...way)
  }
  return true
}

/** The real constellations, Diego's skills, or neither: turning one on turns the other off. */
export function showLines(lines: Lines) {
  skyStore().setState({ lines })
  view.wake()
  wake()
}

/** A hand on the sky: `area` is all of it, `dome` the observatory, where a press leads back. */
export function watchHand(area: HTMLElement, dome: HTMLElement): () => void {
  const done = new AbortController()
  const { signal } = done
  let hand: { id: number; x: number; y: number; at: number; from: Point; far: boolean } | null =
    null
  /** Degrees per ms, over the last few moves. */
  const speed = { turn: 0, up: 0 }
  let dragged = false

  const down = (event: PointerEvent) => {
    // A second finger: the browser zooms, and the drag is over.
    if (!event.isPrimary) return letGo(false)
    if (event.button !== 0 || !inTheSky()) return
    const { clientX: x, clientY: y } = event
    hand = { id: event.pointerId, x, y, at: event.timeStamp, from: { x, y }, far: false }
    speed.turn = speed.up = 0
    dragged = false
    sight.mouse = null
    view.hold()
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }
  const move = (event: PointerEvent) => {
    const { clientX: x, clientY: y } = event
    if (!hand) {
      // Touch has no resting place; a pen in the air points like a mouse.
      if (event.pointerType === 'touch' || event.currentTarget !== area) return
      sight.mouse = { x, y }
      wake()
      return
    }
    if (event.pointerId !== hand.id) return
    // The button came up where the page couldn't see it, or the way back has begun.
    if (event.buttons === 0 || !inTheSky()) return letGo(false)
    hand.far ||= Math.hypot(x - hand.from.x, y - hand.from.y) > SLOP
    if (!hand.far) return
    const per = lens.perDegree()
    const [turn, up] = [-(x - hand.x) / per.x, (y - hand.y) / per.y]
    if (turn === 0 && up === 0) return
    view.drag(turn, up)
    const passed = Math.max(1, event.timeStamp - hand.at)
    // It had stopped in between: what came before doesn't count.
    if (passed > glide.last) speed.turn = speed.up = 0
    speed.turn = speed.turn * 0.6 + (turn / passed) * 0.4
    speed.up = speed.up * 0.6 + (up / passed) * 0.4
    hand.x = x
    hand.y = y
    hand.at = event.timeStamp
    wake()
  }
  const letGo = (gliding: boolean) => {
    if (!hand) return
    dragged = hand.far
    hand = null
    if (gliding) view.release(speed.turn, speed.up)
    else view.release(0, 0)
    wake()
  }
  const up = (event: PointerEvent) => {
    if (event.pointerId !== hand?.id) return
    // Held still before it was let go: no glide.
    letGo(!wayIn.calm() && event.timeStamp - hand.at < glide.last)
  }
  const cancel = (event: PointerEvent) => {
    if (event.pointerId === hand?.id) letGo(false)
  }
  for (const element of [area, dome]) {
    element.addEventListener('pointerdown', down, { signal })
    element.addEventListener('pointermove', move, { signal })
    element.addEventListener('pointerup', up, { signal })
    element.addEventListener('pointercancel', cancel, { signal })
    element.addEventListener('lostpointercapture', cancel, { signal })
  }
  area.addEventListener(
    'pointerleave',
    () => {
      if (!sight.mouse) return
      sight.mouse = null
      wake()
    },
    { signal },
  )
  // The click that ends a drag isn't a press on the observatory.
  dome.addEventListener('click', (event) => dragged && event.stopPropagation(), { signal })
  return () => {
    done.abort()
    clearTimeout(fading)
    sight.mouse = null
  }
}
