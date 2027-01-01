import type { Camera, Object3D } from 'three'
import type { Area } from '../../state/journey-store.ts'
import type { ClearView } from '../logic/aside.ts'
import type { Places } from '../logic/places.ts'
import type { BodyId } from './bodies.ts'

export interface LampFrom {
  /** The ship's distance from the sun, and from the planet. */
  distance: number
  toPlanet: number
  border: boolean
}

/** What every System object gets each frame. */
export interface FrameContext {
  /** Seconds since the last frame (0 when held still). */
  dt: number
  /** Seconds since the System mounted, for blinks and bobs. */
  time: number
  reduced: boolean
  camera: Camera
  /** Where everything is now, seen from the sun. */
  places: Places
  /** Where the ship is: beside the black hole the small bodies aren't drawn (D-119). */
  area: Area
  /** Past the solar system's edge, beside Planet 404 (feature 011). */
  outside: boolean
  /** How Planet 404's lamp is seen: where the ship is, and whether it is drawn at the
   * picture's border when it lies beyond. */
  lampFrom: Readonly<LampFrom>
  /** The two clocks' dates, in ms (D-085). */
  planetDate: number
  localDate: number
  /** Bodies out of view while a landing looks past them (FR-019), with all that is on or around them. */
  hidden: ReadonlySet<BodyId>
  /** What small things keep clear of while the ship is landed on the comet (D-129). */
  clear: Readonly<ClearView>
  /**
   * What the visitor points at grows a little (FR-012): its size now, by the body a place is on, or
   * by the place itself. Nothing in it is at its own size.
   */
  swell: ReadonlyMap<string, number>
}

/** A built object of the System, and its per-frame update. */
export interface Body {
  object: Object3D
  tick?: (frame: FrameContext) => void
}
