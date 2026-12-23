import type { Camera, Object3D } from 'three'

/** What every System object gets each frame. */
export interface FrameContext {
  /** Seconds since the last frame (0 when held still). */
  dt: number
  /** Seconds since the System mounted, for blinks and bobs. */
  time: number
  reduced: boolean
  camera: Camera
}

/** A built object of the System, and its per-frame update. */
export interface Body {
  object: Object3D
  tick?: (frame: FrameContext) => void
}
