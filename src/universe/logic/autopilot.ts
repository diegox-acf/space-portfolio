import { motion } from '../../../tokens/generated/tokens.ts'
import { LAYOUT } from '../system/layout.ts'

// The autopilot's path to a destination (data-model.md › Flight state `auto`; research R6): a gentle
// curve that goes around the sun when the straight line would cross it, ending just off the target
// even while it moves on its orbit, on a side that keeps clear of the planet it circles. The easing comes in as a function, so this module stays pure.

const A = motion.autopilot

export interface AutopilotRun {
  target: string
  /** Which side it arrives on: radians around the target from the straight line. */
  side: number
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
}

export interface Pose {
  x: number
  z: number
  heading: number
}

type Target = { x: number; z: number; radius: number }
/** The planet a destination circles close by. */
export type Host = Target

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
  const r = arrivalDistance(target.radius)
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
  for (let i = 0; i <= SAMPLES; i++) {
    bezier(run, i / SAMPLES, sample)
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
  bend(len * A.bow)
  if (closest(run, 0, 0) >= clear) return
  // Around the sun, on the side the line already leans to, bent until the whole path clears it.
  if (mx * px + mz * pz < 0) {
    px = -px
    pz = -pz
  }
  for (let push = len * A.bow; push < 120; push += 2) {
    bend(push)
    if (closest(run, 0, 0) >= clear) return
  }
}

/** Sides to arrive on, from the ship's own outward, in radians. */
const SIDES = Array.from(
  { length: 24 },
  (_, i) => ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 12,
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
    p0x: from.x,
    p0z: from.z,
    cx: 0,
    cz: 0,
    ex: 0,
    ez: 0,
    t: 0,
    duration: A.min,
    speed: 0,
  }
  const aim = (side: number) => {
    run.side = side
    placeEnd(run, target)
    placeControl(run)
  }
  if (avoid.length > 0) {
    // Near Earth, places crowd together: arrive on the first side whose path stays off these bodies.
    let best = 0
    let bestGap = -Infinity
    for (const side of SIDES) {
      aim(side)
      let gap = Infinity
      for (const body of avoid) gap = Math.min(gap, closest(run, body.x, body.z) - body.radius)
      if (gap > bestGap) {
        best = side
        bestGap = gap
      }
      if (gap >= LAYOUT.bodyPad) break
    }
    aim(best)
  } else aim(0)
  const len = Math.hypot(run.ex - run.p0x, run.ez - run.p0z)
  // Planet 404 is farther than any two places of the system: longer, or it would be a blur (D-159).
  run.duration = Math.max(A.min, Math.min(A.max, len / A.speed), len / A.farSpeed)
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
  run.speed = A.cruise * Math.sin(Math.PI * run.t)
  return run.t >= 1
}
