// The flight's live state, outside React renders (research R6, data-model.md › Flight state): the
// scene steps it each frame, and the HUD (a separate React tree, outside the canvas) writes the
// visitor's input into it. One per mounted System; `resetRuntime()` starts a fresh one.
import type { KeyInput } from '../input/keys.ts'
import { createFlight, type FlightState } from '../logic/flight.ts'
import type { Placed } from '../logic/range.ts'
import type { StartSpot } from '../logic/start.ts'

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
  /**
   * What is under a point in client coordinates (a press's), set by the scene: a destination's path,
   * or the id of a body that only has a note.
   */
  pick: (clientX: number, clientY: number) => string | null
  /** Where the destination landed on is on screen, in client coordinates: the card opens out of it. */
  spot: { x: number; y: number } | null
}

let current: FlightRuntime = fresh()

function fresh(start: StartSpot = { x: 0, z: 0, heading: 0 }): FlightRuntime {
  return {
    flight: createFlight(start.x, start.z, start.heading),
    placed: [],
    snaps: 0,
    controls: { keys: { thrust: 0, turn: 0, boost: false }, steer: null, boost: false },
    pick: () => null,
    spot: null,
  }
}

export function flightRuntime(): FlightRuntime {
  return current
}

/** A fresh flight at `start` (beside Earth, logic/start.ts). */
export function resetRuntime(start?: StartSpot): FlightRuntime {
  current = fresh(start)
  return current
}
