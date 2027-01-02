// The press path on the flight area (contracts/controls.md, data-model.md › Press): Pointer Events
// with capture. A quick tap says what it is on (D-077, FR-015); a hold hands control
// back and steers toward the point under the pointer (a finger at once, a mouse after
// `touch.tapMs`); letting go coasts. Where the main pointer is a finger only taps count: the joystick
// steers there (feature 013, FL12). Presses that start on
// the HUD, Boost or Land never reach the flight area, so they never count.
import { classifyPress, steersYet } from '../logic/steer.ts'
import { motion } from '../../../tokens/generated/tokens.ts'

export interface PressHandlers {
  /** Whether a hold steers. */
  steers: () => boolean
  /** The place under a point, in client coordinates, or null. */
  pick: (clientX: number, clientY: number, finger: boolean) => string | null
  /** A tap on a place, or on the empty sky: whether the ship flies off, so other holds let go. */
  tap: (id: string | null, finger: boolean) => boolean
  /** The press has lasted or moved too long to be a tap: the visitor is steering. */
  settle: () => void
  /** A hold began: the visitor takes the controls. */
  hold: () => void
  /** The point a hold steers toward, in client coordinates, or null when it lets go (coast). */
  steer: (point: { x: number; y: number } | null) => void
}

interface Down {
  x: number
  y: number
  at: number
  moved: number
  holding: boolean
  /** Told apart from a tap already. */
  settled: boolean
  timer: ReturnType<typeof setTimeout> | undefined
  /** Where the pointer is now. */
  cx: number
  cy: number
}

type Kind = 'touch' | 'mouse' | 'pen'
const kindOf = (type: string): Kind => (type === 'touch' || type === 'pen' ? type : 'mouse')

export function attachPress(area: HTMLElement, handlers: PressHandlers): () => void {
  const downs = new Map<number, Down>()
  /** The pointer that steers: the latest hold. */
  let steering: number | null = null

  const settle = (down: Down) => {
    if (down.settled) return
    down.settled = true
    handlers.settle()
  }

  const startHold = (id: number, down: Down) => {
    if (down.holding) return
    down.holding = true
    steering = id
    handlers.hold()
    handlers.steer({ x: down.cx, y: down.cy })
  }

  const end = (id: number) => {
    const down = downs.get(id)
    if (!down) return
    clearTimeout(down.timer)
    downs.delete(id)
    if (steering === id) {
      // Back to the latest hold still down, or coast when none is left.
      const left = [...downs].filter(([, d]) => d.holding).at(-1)
      steering = left ? left[0] : null
      handlers.steer(left ? { x: left[1].cx, y: left[1].cy } : null)
    }
    return down
  }

  /** A tap flew somewhere: holds still down stop steering, or they'd take the controls back. */
  const dropHolds = () => {
    for (const d of downs.values()) {
      clearTimeout(d.timer)
      d.holding = false
    }
    if (steering === null) return
    steering = null
    handlers.steer(null)
  }

  const onDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    try {
      area.setPointerCapture(event.pointerId)
    } catch {
      // Not an active pointer any more: nothing to capture.
    }
    const down: Down = {
      x: event.clientX,
      y: event.clientY,
      at: performance.now(),
      moved: 0,
      holding: false,
      settled: false,
      timer: undefined,
      cx: event.clientX,
      cy: event.clientY,
    }
    const id = event.pointerId
    downs.set(id, down)
    if (!handlers.steers()) return
    const kind = kindOf(event.pointerType)
    if (steersYet(kind, 0)) startHold(id, down)
    down.timer = setTimeout(() => {
      startHold(id, down)
      settle(down)
    }, motion.touch.tapMs)
  }

  const onMove = (event: PointerEvent) => {
    const down = downs.get(event.pointerId)
    if (!down) return
    down.moved = Math.max(down.moved, Math.hypot(event.clientX - down.x, event.clientY - down.y))
    down.cx = event.clientX
    down.cy = event.clientY
    if (down.holding && down.moved >= motion.touch.moveP) settle(down)
    if (steering === event.pointerId) handlers.steer({ x: down.cx, y: down.cy })
  }

  const onUp = (event: PointerEvent) => {
    const down = end(event.pointerId)
    if (!down) return
    const ms = performance.now() - down.at
    if (classifyPress(ms, down.moved) !== 'tap') return
    const finger = kindOf(event.pointerType) !== 'mouse'
    if (handlers.tap(handlers.pick(event.clientX, event.clientY, finger), finger)) dropHolds()
  }

  const onCancel = (event: PointerEvent) => {
    end(event.pointerId)
  }

  area.addEventListener('pointerdown', onDown)
  area.addEventListener('pointermove', onMove)
  area.addEventListener('pointerup', onUp)
  area.addEventListener('pointercancel', onCancel)
  // A capture lost without a pointerup (the area hidden by Land, say) ends that press too.
  area.addEventListener('lostpointercapture', onCancel)
  return () => {
    for (const id of [...downs.keys()]) end(id)
    area.removeEventListener('pointerdown', onDown)
    area.removeEventListener('pointermove', onMove)
    area.removeEventListener('pointerup', onUp)
    area.removeEventListener('pointercancel', onCancel)
    area.removeEventListener('lostpointercapture', onCancel)
  }
}
