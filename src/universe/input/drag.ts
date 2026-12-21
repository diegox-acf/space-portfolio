// Dragging sideways across the sky turns the view a little (FR-015): horizontal only, at most
// `parallax.dragYaw` each way. It is decoration: nothing depends on it (WCAG 2.5.1). The sky is
// `touch-action: pan-y pinch-zoom`, so a vertical swipe still scrolls and pinch zoom works. While
// the page is zoomed in, the html element carries `data-zoomed`: the sky goes back to the browser's
// own panning and no drag starts.
import { motion } from '../../../tokens/generated/tokens.ts'
import { onSky } from './sky.ts'

const { dragYaw } = motion.parallax
/** How far a pointer moves before the gesture counts as a drag or a scroll, in px. */
const SLOP = 8

export function createDrag() {
  const state = { yaw: 0 }
  const root = document.documentElement
  let id: number | null = null
  let startX = 0
  let startY = 0
  let startYaw = 0
  let mode: 'drag' | 'other' | null = null

  const viewport = window.visualViewport
  const onZoom = () => {
    if (viewport && viewport.scale > 1.01) root.dataset.zoomed = ''
    else delete root.dataset.zoomed
  }
  viewport?.addEventListener('resize', onZoom)
  onZoom()

  const onDown = (event: PointerEvent) => {
    if (!event.isPrimary || 'zoomed' in root.dataset || !onSky(event.target, event.clientY)) return
    id = event.pointerId
    startX = event.clientX
    startY = event.clientY
    startYaw = state.yaw
    mode = null
  }
  const onMove = (event: PointerEvent) => {
    if (event.pointerId !== id) return
    const dx = event.clientX - startX
    const dy = event.clientY - startY
    if (mode === null) {
      if (Math.hypot(dx, dy) < SLOP) return
      mode = Math.abs(dx) > Math.abs(dy) ? 'drag' : 'other'
    }
    if (mode !== 'drag') return
    // A drag across the whole window sweeps the whole range. Dragging right gives a positive yaw,
    // which turns the camera left, so the sky follows the finger.
    const turn = startYaw + (dx / Math.max(1, window.innerWidth)) * dragYaw * 2
    state.yaw = Math.max(-dragYaw, Math.min(dragYaw, turn))
  }
  const onEnd = (event: PointerEvent) => {
    if (event.pointerId === id) id = null
  }
  document.addEventListener('pointerdown', onDown)
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerup', onEnd)
  window.addEventListener('pointercancel', onEnd)

  return {
    state,
    /** Back to straight ahead: a new hero (another route and back) starts unturned. */
    reset() {
      state.yaw = 0
      id = null
    },
    dispose() {
      viewport?.removeEventListener('resize', onZoom)
      delete root.dataset.zoomed
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
    },
  }
}
