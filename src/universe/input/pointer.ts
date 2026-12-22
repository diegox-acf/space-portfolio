// The pointer for parallax and the pull (FR-012, FR-013): a mouse or pen across the window. Touch
// is left to tilt and the drag. Leaving the window (or the window losing focus) returns it to rest.

export interface PointerState {
  /** A mouse or pen is over the window. */
  inside: boolean
  x: number
  y: number
}

export function createPointer() {
  const state: PointerState = { inside: false, x: 0, y: 0 }
  const onMove = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    state.inside = true
    state.x = event.clientX
    state.y = event.clientY
  }
  const onOut = (event: MouseEvent) => {
    if (!event.relatedTarget) state.inside = false
  }
  const onBlur = () => {
    state.inside = false
  }
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('mouseout', onOut)
  window.addEventListener('blur', onBlur)
  return {
    state,
    dispose() {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('mouseout', onOut)
      window.removeEventListener('blur', onBlur)
    },
  }
}
