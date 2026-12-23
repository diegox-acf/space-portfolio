import { motion } from '../../../tokens/generated/tokens.ts'

// The autopilot's path to a destination (data-model.md › Flight state `auto`; research R6): a gentle
// curve that goes around the sun when the straight line would cross it, ending just off the target
// even while it moves on its orbit. The easing comes in as a function, so this module stays pure.

const A = motion.autopilot

export interface AutopilotRun {
  target: string
  p0x: number
  p0z: number
  cx: number
  cz: number
  ex: number
  ez: number
  /** Progress 0…1. */
  t: number
  /** Seconds, between `autopilot.min` and `autopilot.max`. */
  duration: number
  /** Speed along the path now, for the camera and the exhaust. */
  speed: number
}

export interface Pose {
  x: number
  z: number
  heading: number
}

type Target = { x: number; z: number; size: number }

/** How far from a destination's centre the autopilot stops. */
export function arrivalDistance(size: number): number {
  return size * A.arriveScale + A.arrivePad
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
  const r = arrivalDistance(target.size)
  run.ex = target.x + dx * r
  run.ez = target.z + dz * r
}

function placeControl(run: AutopilotRun): void {
  const abx = run.ex - run.p0x
  const abz = run.ez - run.p0z
  const len2 = abx * abx + abz * abz || 1
  const len = Math.sqrt(len2)
  const t = Math.max(0, Math.min(1, -(run.p0x * abx + run.p0z * abz) / len2))
  const nx = run.p0x + abx * t
  const nz = run.p0z + abz * t
  const dSun = Math.hypot(nx, nz)
  let px = -abz / len
  let pz = abx / len
  if (dSun < A.sunClear && t > 0.05 && t < 0.95) {
    // Around the sun, on the side the line already leans to.
    if (nx * px + nz * pz < 0) {
      px = -px
      pz = -pz
    }
    const push = A.sunClear - dSun + 4
    run.cx = nx + px * push
    run.cz = nz + pz * push
  } else {
    run.cx = (run.p0x + run.ex) / 2 + px * len * A.bow
    run.cz = (run.p0z + run.ez) / 2 + pz * len * A.bow
  }
}

export function planAutopilot(
  from: { x: number; z: number },
  target: Target,
  id: string,
): AutopilotRun {
  const run: AutopilotRun = {
    target: id,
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
  placeEnd(run, target)
  placeControl(run)
  const len = Math.hypot(run.ex - run.p0x, run.ez - run.p0z)
  run.duration = Math.max(A.min, Math.min(A.max, len / A.speed))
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
