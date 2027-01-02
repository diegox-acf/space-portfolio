import { motion } from '../../../tokens/generated/tokens.ts'
import { LAYOUT } from '../system/layout.ts'
import { wrap } from './flight.ts'

// The autopilot's path to a destination (data-model.md › Flight state `auto`; research R6): a gentle
// curve that goes around the sun when the straight line would cross it, ending just off the target
// even while it moves on its orbit, on a side that keeps clear of the planet it circles. The easing comes in as a function, so this module stays pure.

const A = motion.autopilot

export interface AutopilotRun {
  target: string
  /** Which side it arrives on: radians around the target from the straight line. */
  side: number
  /** How far the curve bows out, as a share of its length; negative to the other side. */
  bow: number
  p0x: number
  p0z: number
  cx: number
  cz: number
  ex: number
  ez: number
  /** Progress 0…1. */
  t: number
  /** Seconds, from `autopilot.min` to `autopilot.max`; more for a very long way. */
  duration: number
  /** Speed along the path now, for the camera and the exhaust. */
  speed: number
  /** How far the nose still is from where it ends, never jumping from one way round to the other. */
  off: number
}

export interface Pose {
  x: number
  z: number
  heading: number
}

/** The planet a destination circles close by. */
export type Host = { x: number; z: number; radius: number }
/**
 * `stop`: how far from its centre the flight ends, where that isn't the arrival distance.
 * `heading`: where the nose points at the end, where that isn't simply ahead.
 */
type Target = Host & { stop?: number; heading?: number }

/** How far from a destination's centre the autopilot stops. */
export function arrivalDistance(radius: number): number {
  return radius * A.arriveScale + A.arrivePad
}

function placeEnd(run: AutopilotRun, target: Target): void {
  let dx = run.p0x - target.x
  let dz = run.p0z - target.z
  const len = Math.hypot(dx, dz)
  if (len < 1e-6) {
    dx = 0
    dz = 1
  } else {
    dx /= len
    dz /= len
  }
  const r = target.stop ?? arrivalDistance(target.radius)
  const cos = Math.cos(run.side)
  const sin = Math.sin(run.side)
  run.ex = target.x + (dx * cos - dz * sin) * r
  run.ez = target.z + (dx * sin + dz * cos) * r
}

const SAMPLES = 32
const sample = { x: 0, z: 0 }
/** The closest the whole path comes to a point. */
function closest(run: AutopilotRun, x: number, z: number): number {
  let best = Infinity
  // At least one sample every unit: the way home from Planet 404 is a long one.
  const samples = Math.max(SAMPLES, Math.ceil(Math.hypot(run.ex - run.p0x, run.ez - run.p0z)))
  for (let i = 0; i <= samples; i++) {
    bezier(run, i / samples, sample)
    best = Math.min(best, Math.hypot(sample.x - x, sample.z - z))
  }
  return best
}

function placeControl(run: AutopilotRun): void {
  const abx = run.ex - run.p0x
  const abz = run.ez - run.p0z
  const len = Math.hypot(abx, abz) || 1
  const mx = (run.p0x + run.ex) / 2
  const mz = (run.p0z + run.ez) / 2
  let px = -abz / len
  let pz = abx / len
  const bend = (push: number) => {
    run.cx = mx + px * push
    run.cz = mz + pz * push
  }
  const from = Math.hypot(run.p0x, run.p0z)
  const to = Math.hypot(run.ex, run.ez)
  // A flight that starts or ends nearer than that can't clear more.
  const clear = Math.min(A.sunClear, from - 0.3, to - 0.3)
  bend(len * run.bow)
  if (closest(run, 0, 0) >= clear) return
  // Around the sun, on the side the line already leans to, bent until the whole path clears it.
  if (mx * px + mz * pz < 0) {
    px = -px
    pz = -pz
  }
  // A long way that bows wide starts past the usual limit: it gets its tries too.
  const first = len * Math.abs(run.bow)
  for (let push = first; push < Math.max(120, first + 60); push += 2) {
    bend(push)
    if (closest(run, 0, 0) >= clear) return
  }
}

/** Sides to arrive on, from the ship's own outward, in radians. */
const SIDES = Array.from(
  { length: 24 },
  (_, i) => ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 12,
)
/** Ways to bow out toward a spot that can't be reached from another side, from the usual one on. */
const BOWS = Array.from(
  { length: 12 },
  (_, i) => (i % 2 ? -1 : 1) * (1 + Math.floor(i / 2)) * A.bow,
)

export function planAutopilot(
  from: { x: number; z: number },
  target: Target,
  id: string,
  avoid: readonly Host[] = [],
): AutopilotRun {
  const run: AutopilotRun = {
    target: id,
    side: 0,
    bow: A.bow,
    p0x: from.x,
    p0z: from.z,
    cx: 0,
    cz: 0,
    ex: 0,
    ez: 0,
    t: 0,
    duration: A.min,
    speed: 0,
    off: 0,
  }
  const aim = (way: number) => {
    if (target.stop === 0) run.bow = way
    else run.side = way
    placeEnd(run, target)
    placeControl(run)
  }
  if (avoid.length > 0) {
    // Near Earth, places crowd together: arrive on the first side whose path stays off these bodies.
    const ways = target.stop === 0 ? BOWS : SIDES
    let best = ways[0]!
    let bestGap = -Infinity
    for (const way of ways) {
      aim(way)
      let gap = Infinity
      for (const body of avoid) gap = Math.min(gap, closest(run, body.x, body.z) - body.radius)
      if (gap > bestGap) {
        best = way
        bestGap = gap
      }
      if (gap >= LAYOUT.bodyPad) break
    }
    aim(best)
  } else aim(target.stop === 0 ? A.bow : 0)
  const len = Math.hypot(run.ex - run.p0x, run.ez - run.p0z)
  // Past the edge, to or from Planet 404: longer, or it would be a blur (D-159).
  const far = Math.max(Math.hypot(run.p0x, run.p0z), Math.hypot(run.ex, run.ez)) > LAYOUT.edge
  run.duration = Math.max(A.min, Math.min(A.max, len / A.speed), far ? len / A.farSpeed : 0)
  return run
}

function bezier(run: AutopilotRun, t: number, out: { x: number; z: number }): void {
  const u = 1 - t
  out.x = u * u * run.p0x + 2 * u * t * run.cx + t * t * run.ex
  out.z = u * u * run.p0z + 2 * u * t * run.cz + t * t * run.ez
}

const ahead = { x: 0, z: 0 }

/** The place and heading at eased progress `e`, written into `out`. */
export function autopilotPose(run: AutopilotRun, e: number, out: Pose): Pose {
  bezier(run, e, out)
  bezier(run, Math.min(1, e + 0.02), ahead)
  const dx = ahead.x - out.x
  const dz = ahead.z - out.z
  if (dx * dx + dz * dz > 1e-9) out.heading = Math.atan2(-dx, -dz)
  return out
}

/** Advances the flight; the end follows the moving target. Returns true on arrival. */
export function stepAutopilot(
  run: AutopilotRun,
  seconds: number,
  ease: (t: number) => number,
  target: Target,
  out: Pose,
): boolean {
  run.t = Math.min(1, run.t + seconds / run.duration)
  placeEnd(run, target)
  autopilotPose(run, ease(run.t), out)
  const { turnFrom } = LAYOUT.start
  if (target.heading !== undefined && run.t > turnFrom) {
    const share = (run.t - turnFrom) / (1 - turnFrom)
    run.off += wrap(target.heading - out.heading - run.off)
    out.heading = wrap(out.heading + run.off * share * share * (3 - 2 * share))
  }
  run.speed = A.cruise * Math.sin(Math.PI * run.t)
  return run.t >= 1
}
