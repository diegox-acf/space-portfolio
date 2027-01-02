import { motion } from '../../../tokens/generated/tokens.ts'
import { LAYOUT } from '../system/layout.ts'

// The ship on the plane (D-079; data-model.md › Flight state). `stepFlight()` mutates the state in
// place with no allocations; the numbers are the flight study's, from the `flight` tokens.

const F = motion.flight

export interface FlightInput {
  /** −1 brake/reverse … 1 full thrust. */
  thrust: number
  /** −1 right … 1 left. */
  turn: number
  boost: boolean
  /** The share of the top speed it may reach, 0…1: the joystick's push (feature 013). */
  most: number
}

export interface FlightState {
  x: number
  z: number
  /** Radians; 0 faces −z. */
  heading: number
  speed: number
  /** Roll into turns, radians. */
  bank: number
  input: FlightInput
}

export interface Body {
  x: number
  z: number
  radius: number
}

export function createFlight(x: number, z: number, heading = 0): FlightState {
  return { x, z, heading, speed: 0, bank: 0, input: { thrust: 0, turn: 0, boost: false, most: 1 } }
}

/** How far the ship can go from its area's centre: past the soft edge it slows and turns back. */
export interface Edges {
  edge: number
  edgeSoft: number
  edgeHard: number
  /** The middle they count from: the area's own, unless it says otherwise. */
  x?: number
  z?: number
}

/** The unit vector a heading points along. */
export function direction(heading: number): { x: number; z: number } {
  return { x: -Math.sin(heading), z: -Math.cos(heading) }
}

/** The angle wrapped into −π…π. */
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** Keeps the ship off the bodies' surfaces. */
export function keepOff(s: { x: number; z: number }, bodies: readonly Body[]): void {
  for (const b of bodies) {
    const dx = s.x - b.x
    const dz = s.z - b.z
    const min = b.radius + LAYOUT.bodyPad
    const len = Math.hypot(dx, dz)
    if (len < min && len > 1e-4) {
      s.x += (dx * (min - len)) / len
      s.z += (dz * (min - len)) / len
    }
  }
}

export function stepFlight(
  s: FlightState,
  seconds: number,
  bodies: readonly Body[],
  reduced: boolean,
  edges: Edges = LAYOUT,
): void {
  const dt = Math.min(seconds, F.maxStep)
  const { thrust, turn } = s.input
  const boost = s.input.boost && thrust > 0
  const max = (boost ? F.boostMax : F.max) * s.input.most

  if (thrust > 0) s.speed += F.accel * thrust * (boost ? F.boostAccel : 1) * dt
  else if (thrust < 0) s.speed += F.brake * thrust * dt
  else s.speed *= Math.exp(-F.drag * dt)
  if (s.speed > max) s.speed = max + (s.speed - max) * Math.exp(-3 * dt)
  s.speed = Math.max(F.reverse, s.speed)

  // Turning bites harder with speed.
  const grip = 0.55 + 0.45 * Math.min(1, Math.abs(s.speed) / F.max)
  s.heading += turn * F.turn * grip * dt

  // The soft edge: past it the ship slows and turns back toward the centre.
  const cx = edges.x ?? 0
  const cz = edges.z ?? 0
  const out = Math.hypot(s.x - cx, s.z - cz)
  if (out > edges.edge) {
    const k = Math.min(1, (out - edges.edge) / edges.edgeSoft)
    s.speed *= Math.exp(-k * F.edgeSlow * dt)
    const home = Math.atan2(s.x - cx, s.z - cz)
    s.heading += wrap(home - s.heading) * k * F.edgeTurn * dt
  }

  s.x += -Math.sin(s.heading) * s.speed * dt
  s.z += -Math.cos(s.heading) * s.speed * dt

  keepOff(s, bodies)

  const d = Math.hypot(s.x - cx, s.z - cz)
  if (d > edges.edgeHard) {
    s.x = cx + ((s.x - cx) * edges.edgeHard) / d
    s.z = cz + ((s.z - cz) * edges.edgeHard) / d
  }

  const want = reduced ? 0 : turn * F.bank * Math.min(1, Math.abs(s.speed) / 4 + 0.3)
  s.bank = reduced ? 0 : s.bank + (want - s.bank) * (1 - Math.exp(-6 * dt))
}
