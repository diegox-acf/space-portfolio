import { motion } from '../../../tokens/generated/tokens.ts'
import { wrap, type FlightInput } from './flight.ts'

// The joystick's rules (feature 013; contracts/flying.md FL1 to FL4, research R4), and how the
// visitor's controls come together in the flight's input.

const S = motion.steer

/** Where the knob is: each −1 to 1, y down, never more than 1 from the middle. */
export interface Knob {
  x: number
  y: number
}

/** The knob for a finger this far from the ring's middle, in pixels. */
export function knobAt(dx: number, dy: number): Knob {
  const far = Math.max(motion.knob.reach, Math.hypot(dx, dy))
  return { x: dx / far, y: dy / far }
}

/** Out of the dead zone in the middle: it steers. */
export const pushed = (knob: Knob): boolean => Math.hypot(knob.x, knob.y) > motion.knob.dead

/** What a hold asks of the ship; `most` as in FlightInput. */
export interface Aim {
  thrust: number
  turn: number
  most: number
}

/**
 * Turns the ship to where the knob points on the screen and flies there, as hard as it is pushed.
 * `yaw` is the camera's turn: 0 from above, where up is north.
 */
export function steerByKnob(knob: Knob, yaw: number, heading: number, out: Aim): Aim {
  const push = Math.min(1, Math.hypot(knob.x, knob.y))
  const diff = wrap(yaw + Math.atan2(-knob.x, -knob.y) - heading)
  out.turn = Math.max(-1, Math.min(1, diff * S.gain))
  out.thrust = Math.abs(diff) < S.aim ? push : S.wide
  out.most = push
  return out
}

/**
 * The held keys, a hold (the knob, or a mouse on the sky) and the Boost button, in the flight's input.
 * The keys win; the button alone flies straight ahead, which Shift alone doesn't (Shift+Tab).
 */
export function mergeInput(
  keys: { thrust: number; turn: number; boost: boolean },
  hold: Aim | null,
  push: boolean,
  input: FlightInput,
): void {
  input.thrust = keys.thrust || hold?.thrust || (push ? 1 : 0)
  input.turn = keys.turn || hold?.turn || 0
  input.boost = keys.boost || push
  input.most = keys.thrust === 0 && hold ? hold.most : 1
}
