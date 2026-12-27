import { motion } from '../../../tokens/generated/tokens.ts'
import { LAYOUT } from '../system/layout.ts'
import { smooth } from './fall-path.ts'
import { wrap, type FlightState } from './flight.ts'

// The gravity trap (feature 006, D-117, D-121; data-model.md › Trap): once a ship flown by hand is
// closer than `ring`, the black hole has it, and only the autopilot gets it out. Pure; the hole is the
// origin of its area.

const T = motion.trap
const { ring, hole, caught } = LAYOUT.void

/** How deep in the pull: 0 at the ring, 1 at the hole's edge. */
const depth = (out: number) => Math.min(1, Math.max(0, (ring - out) / (ring - hole)))

/** The pull at `out` from the hole's centre, in units a second. Nothing from the ring on. */
export const pull = (out: number) =>
  out >= ring ? 0 : T.pull + T.grow * Math.pow(depth(out), T.power)

/** How far the ship is stretched, 0…1. */
export const stretch = (out: number) => smooth(T.stretchFrom, 1, depth(out))

/** What the stretch does to its length and its width. */
export const longer = (s: number) => 1 + T.long * s
export const thinner = (s: number) => 1 - T.thin * s

/**
 * A ship that came from outside the ring and is inside it now: true when its engine drove it in, so it
 * falls. One that only coasts, or brakes, is left at the ring, and stands.
 */
export function enters(s: FlightState): boolean {
  const out = Math.hypot(s.x, s.z)
  if (out >= ring) return false
  if (s.input.thrust * s.speed > 0) return true
  const back = (ring + 0.01) / Math.max(out, 1e-6)
  s.x *= back
  s.z *= back
  s.speed = 0
  return false
}

/**
 * One step of the fall: whatever speed it came with is braked away, then the pull takes over, a little
 * sideways, so it circles in. The controls count for nothing. True once the hole has it.
 */
export function stepFall(s: FlightState, seconds: number, reduced: boolean): boolean {
  const dt = Math.min(seconds, motion.flight.maxStep)
  const before = Math.hypot(s.x, s.z)
  if (before < caught) return true
  s.speed *= Math.exp(-(T.brake + T.drag) * dt)
  const k = depth(before)
  const by = (T.pull + T.grow * Math.pow(k, T.power)) * dt
  const inX = -s.x / before
  const inZ = -s.z / before
  s.x += -Math.sin(s.heading) * s.speed * dt + (inX - inZ * T.side) * by
  s.z += -Math.cos(s.heading) * s.speed * dt + (inZ + inX * T.side) * by
  // Never out again, whichever way it was going.
  const out = Math.hypot(s.x, s.z)
  if (out > before) {
    s.x *= before / out
    s.z *= before / out
  }
  // Nose first, like the letters.
  s.heading += wrap(Math.atan2(s.x, s.z) - s.heading) * (1 - Math.exp(-T.turn * k * k * dt))
  s.bank = reduced ? 0 : s.bank * Math.exp(-T.level * dt)
  return Math.min(out, before) < caught
}
