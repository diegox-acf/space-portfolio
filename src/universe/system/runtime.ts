// The flight's live state, outside React renders (research R6, data-model.md › Flight state): the
// scene steps it each frame, and the HUD (a separate React tree, outside the canvas) writes the
// visitor's input into it. One per mounted System; `resetRuntime()` starts a fresh one.
import type { KeyInput } from '../input/keys.ts'
import type { Knob } from '../logic/knob.ts'
import { createFlight, type FlightState } from '../logic/flight.ts'
import type { LeavingView } from '../logic/heliopause.ts'
import type { ShownLabel } from '../logic/label-place.ts'
import type { Placed } from '../logic/range.ts'
import type { Reticle } from '../logic/reticle.ts'
import type { StartSpot } from '../logic/start.ts'

export interface FlightRuntime {
  flight: FlightState
  /** The destinations where they are now, updated by the scene each frame. */
  placed: Placed[]
  /** Bumped when the scene should snap the camera (a view switch under reduced motion). */
  snaps: number
  /**
   * The visitor's controls, written by the HUD and merged into `flight.input` by the scene each
   * frame: held keys; the point a mouse's hold steers toward (client coordinates), never where the
   * main pointer is a finger; the joystick's knob, null in its dead zone; the held Boost button.
   */
  controls: {
    keys: KeyInput
    steer: { x: number; y: number } | null
    knob: Knob | null
    push: boolean
  }
  /**
   * What is under a point in client coordinates (a press's), set by the scene: a destination's path,
   * or the id of a body that only has a note. A finger reaches a little further than a mouse.
   */
  pick: (clientX: number, clientY: number, finger: boolean) => string | null
  /** Where a mouse is over the sky, in client coordinates, or null (data-model.md › Pointing). */
  pointer: { x: number; y: number } | null
  /** On a phone: the place whose label the first tap shows, until a second tap or something else. */
  held: string | null
  /** The printed label on screen (hud/reticle.tsx): it counts as the place it names. */
  label: ShownLabel | null
  /** Esc put this place's label away; pointing at anything else forgets it (WCAG 1.4.13). */
  dismissed: string | null
  /** Where the destination landed on is on screen, in client coordinates: the card opens out of it. */
  spot: { x: number; y: number } | null
  /** The middle of S2's circle, in shares of the screen: the black hole, then the ship. */
  iris: { x: number; y: number }
}

let current: FlightRuntime = fresh()

function fresh(start: StartSpot = { x: 0, z: 0, heading: 0 }): FlightRuntime {
  return {
    flight: createFlight(start.x, start.z, start.heading),
    placed: [],
    snaps: 0,
    controls: {
      keys: { thrust: 0, turn: 0, boost: false },
      ...{ steer: null, knob: null, push: false },
    },
    pick: () => null,
    pointer: null,
    held: null,
    label: null,
    dismissed: null,
    spot: null,
    iris: { x: 0.5, y: 0.5 },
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

/** What the reticle and its label show, filled in place by the scene each frame. */
export interface PointingView {
  /** The place, or null when the reticle is only pulled toward the black hole. */
  id: string | null
  name: string
  kind: string
  /** After a phone's first tap: the label asks for the second. */
  held: boolean
  /** The mouse is there too, and not somewhere else after a finger's tap. */
  atMouse: boolean
  reticle: Reticle
  /** The screen, in pixels. */
  width: number
  height: number
}

/** What the scene says each frame and the HUD draws: the HUD hands in how, and gets the function that
 * takes it back. */
function channel<T>() {
  let painter: ((view: T | null) => void) | null = null
  return {
    paint: (paint: (view: T | null) => void): (() => void) => {
      painter = paint
      return () => {
        if (painter === paint) painter = null
      }
    },
    show: (view: T | null) => painter?.(view),
  }
}
export const { paint: paintPointing, show: showPointing } = channel<PointingView>()
/** On the way through the heliopause (hud/leaving.tsx); null when nothing of it shows. */
export const { paint: paintLeaving, show: showLeaving } = channel<LeavingView>()
