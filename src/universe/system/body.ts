import type { Camera, Object3D } from 'three'
import type { Places } from '../logic/places.ts'

/** What every System object gets each frame. */
export interface FrameContext {
  /** Seconds since the last frame (0 when held still). */
  dt: number
  /** Seconds since the System mounted, for blinks and bobs. */
  time: number
  reduced: boolean
  camera: Camera
  /** Where everything is now. */
  places: Places
  /** The two clocks' dates, in ms (D-085). */
  planetDate: number
  localDate: number
}

/** A built object of the System, and its per-frame update. */
export interface Body {
  object: Object3D
  tick?: (frame: FrameContext) => void
}
