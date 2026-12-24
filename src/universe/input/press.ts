// The press path on the flight area (contracts/controls.md, data-model.md › Press): Pointer Events
// with capture. A quick tap on a destination starts the autopilot (D-077); a hold hands control
// back and steers toward the point under the pointer (a finger at once, a mouse after
// `touch.tapMs`); letting go coasts. Presses that start on
// the HUD, Boost or Land never reach the flight area, so they never count.
import { classifyPress, steersYet } from '../logic/steer.ts'
import { motion } from '../../../tokens/generated/tokens.ts'

export interface PressHandlers {
  /** The destination under a point, in client coordinates, or null. */
  pick: (clientX: number, clientY: number) => string | null
  /** A tap picked something: whether the ship flies there (a place with only a note: false). */
  fly: (id: string) => boolean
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
    for (const d of downs.values()) d.holding = false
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
      timer: undefined,
      cx: event.clientX,
      cy: event.clientY,
    }
    const id = event.pointerId
    downs.set(id, down)
    const kind = kindOf(event.pointerType)
    if (steersYet(kind, 0)) startHold(id, down)
    else down.timer = setTimeout(() => startHold(id, down), motion.touch.tapMs)
  }

  const onMove = (event: PointerEvent) => {
    const down = downs.get(event.pointerId)
    if (!down) return
    down.moved = Math.max(down.moved, Math.hypot(event.clientX - down.x, event.clientY - down.y))
    down.cx = event.clientX
    down.cy = event.clientY
    if (steering === event.pointerId) handlers.steer({ x: down.cx, y: down.cy })
  }

  const onUp = (event: PointerEvent) => {
    const down = end(event.pointerId)
    if (!down) return
    const ms = performance.now() - down.at
    if (classifyPress(ms, down.moved) !== 'tap') return
    const id = handlers.pick(event.clientX, event.clientY)
    if (!id) return
    if (handlers.fly(id)) dropHolds()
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
