// The press path on the flight area (contracts/controls.md, data-model.md › Press): Pointer Events
// with capture. A quick tap on a destination starts the autopilot (D-077); a hold hands control
// back (a finger at once, a mouse after `touch.tapMs`), and steers from US3. Presses that start on
// the HUD, Boost or Land never reach the flight area, so they never count.
import { classifyPress, steersYet } from '../logic/steer.ts'
import { motion } from '../../../tokens/generated/tokens.ts'

export interface PressHandlers {
  /** The destination under a point, in client coordinates, or null. */
  pick: (clientX: number, clientY: number) => string | null
  fly: (id: string) => void
  /** A hold began: the visitor takes the controls. */
  hold: () => void
}

interface Down {
  x: number
  y: number
  at: number
  moved: number
  holding: boolean
  timer: ReturnType<typeof setTimeout> | undefined
}

type Kind = 'touch' | 'mouse' | 'pen'
const kindOf = (type: string): Kind => (type === 'touch' || type === 'pen' ? type : 'mouse')

export function attachPress(area: HTMLElement, handlers: PressHandlers): () => void {
  const downs = new Map<number, Down>()

  const startHold = (down: Down) => {
    if (down.holding) return
    down.holding = true
    handlers.hold()
  }

  const end = (id: number) => {
    const down = downs.get(id)
    if (!down) return
    clearTimeout(down.timer)
    downs.delete(id)
    return down
  }

  const onDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    area.setPointerCapture?.(event.pointerId)
    const down: Down = {
      x: event.clientX,
      y: event.clientY,
      at: performance.now(),
      moved: 0,
      holding: false,
      timer: undefined,
    }
    downs.set(event.pointerId, down)
    const kind = kindOf(event.pointerType)
    if (steersYet(kind, 0)) startHold(down)
    else down.timer = setTimeout(() => startHold(down), motion.touch.tapMs)
  }

  const onMove = (event: PointerEvent) => {
    const down = downs.get(event.pointerId)
    if (!down) return
    down.moved = Math.max(down.moved, Math.hypot(event.clientX - down.x, event.clientY - down.y))
  }

  const onUp = (event: PointerEvent) => {
    const down = end(event.pointerId)
    if (!down) return
    const ms = performance.now() - down.at
    if (classifyPress(ms, down.moved) !== 'tap') return
    const id = handlers.pick(event.clientX, event.clientY)
    if (id) handlers.fly(id)
  }

  const onCancel = (event: PointerEvent) => {
    end(event.pointerId)
  }

  area.addEventListener('pointerdown', onDown)
  area.addEventListener('pointermove', onMove)
  area.addEventListener('pointerup', onUp)
  area.addEventListener('pointercancel', onCancel)
  return () => {
    for (const id of [...downs.keys()]) end(id)
    area.removeEventListener('pointerdown', onDown)
    area.removeEventListener('pointermove', onMove)
    area.removeEventListener('pointerup', onUp)
    area.removeEventListener('pointercancel', onCancel)
  }
}
