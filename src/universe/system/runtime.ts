// The flight's live state, outside React renders (research R6, data-model.md › Flight state): the
// scene steps it each frame, and the HUD (a separate React tree, outside the canvas) writes the
// visitor's input into it. One per mounted System; `resetRuntime()` starts a fresh one.
import type { KeyInput } from '../input/keys.ts'
import { createFlight, type FlightState } from '../logic/flight.ts'
import type { Placed } from './assemble.ts'

/**
 * This visit's flight facts that are never stored: the newest planet pulses until the first Land.
 */
export const visit = { landed: false }

/** Where the ship waits after the warp: just outside the sun, nose toward it (the flight study). */
/** Where every flight starts: outside every destination's range (D-083), facing the sun. */
export const START = { x: 0, z: 10.5, heading: 0 }

export interface FlightRuntime {
  flight: FlightState
  /** The destinations where they are now, updated by the scene each frame. */
  placed: Placed[]
  /** Bumped when the scene should snap the camera (a view switch under reduced motion). */
  snaps: number
  /**
   * The visitor's controls, written by the HUD and merged into `flight.input` by the scene each
   * frame: held keys, the point a hold steers toward (client coordinates), the Boost button.
   */
  controls: { keys: KeyInput; steer: { x: number; y: number } | null; boost: boolean }
  /** The destination under a point in client coordinates (a press's), set by the scene. */
  pick: (clientX: number, clientY: number) => string | null
}

let current: FlightRuntime = fresh()

function fresh(): FlightRuntime {
  return {
    flight: createFlight(START.x, START.z, START.heading),
    placed: [],
    snaps: 0,
    controls: { keys: { thrust: 0, turn: 0, boost: false }, steer: null, boost: false },
    pick: () => null,
  }
}

export function flightRuntime(): FlightRuntime {
  return current
}

export function resetRuntime(): FlightRuntime {
  current = fresh()
  return current
}
