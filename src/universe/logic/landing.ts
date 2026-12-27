import { motion } from '../../../tokens/generated/tokens.ts'
import type { CameraPose } from './cameras.ts'
import type { Places, Spot } from './places.ts'
import type { Placed } from './range.ts'
import type { Destination, Framing } from './world.ts'

// The landing camera (data-model.md › Framing, research R6): a swoop into a slow orbit around the
// destination, framed as F1 (D-087), and the way back to the flight camera. Pure: the scene steps it
// and applies the pose. Every angle is on the flight plane, around the destination.

const L = motion.landing
const F = motion.framing
const HALF = Math.tan((motion.cameras.fov * Math.PI) / 360)
/** The Moon's mission is seen from this far around from Earth, on the lander's side. */
const BESIDE_MOON = 1.3

export interface View {
  aspect: number
  /** A sheet at the bottom instead of a card on the right. */
  phone: boolean
}

export interface Scene {
  places: Places
  /** The black hole in its own area, where the ship lands at it (feature 006). */
  beside?: Placed
}

export interface LandingRun {
  dest: Destination
  /** 0…1 through the swoop. */
  t: number
  /** Where the camera was, relative to the destination. */
  from: CameraPose | null
  /** The angle it settles at, counted from `reference`, so the view turns with the place. */
  side: number
  /** Seconds since it settled, for the slow circling. */
  resting: number
  shipGone: boolean
  cardOpen: boolean
  settled: boolean
}

const turnBetween = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const placeOf = (d: Destination, { places, beside }: Scene) =>
  beside?.id === d.id ? beside : places.placed.find((p) => p.id === d.id)!

/**
 * The direction a place's view turns with: the sun's for Earth, Earth's for the Moon, outward for
 * the station (which circles Earth every 40 seconds), the comet's flank. The rest keep their side.
 */
function reference(d: Destination, scene: Scene, at: Spot): number {
  const { earth } = scene.places.bodies
  switch (d.framing.side) {
    case 'sunlit':
      return Math.atan2(-at.z, -at.x)
    case 'outward':
      return Math.atan2(at.z - earth.z, at.x - earth.x)
    case 'beside':
      return d.host === 'moon'
        ? Math.atan2(earth.z - at.z, earth.x - at.x)
        : Math.atan2(at.x, -at.z)
    case 'approach':
      return 0
  }
}

/** The angle to settle at, from the reference. */
function settleSide(d: Destination, scene: Scene, at: Spot, from: CameraPose | null): number {
  switch (d.framing.side) {
    case 'sunlit': {
      // Turned aside when the Moon stands on that side, so it is never in front of Earth.
      const { moon } = scene.places.bodies
      const toMoon = Math.atan2(moon.z - at.z, moon.x - at.x)
      const gap = turnBetween(reference(d, scene, at) - toMoon)
      if (Math.abs(gap) >= F.moonTurn) return 0
      return (gap < 0 ? -1 : 1) * F.moonTurn - gap
    }
    case 'beside':
      return d.host === 'moon' ? -BESIDE_MOON : 0
    case 'outward':
      return 0
    case 'approach': {
      const dx = from ? from.px - at.x : 0
      const dz = from ? from.pz - at.z : 0
      const sunward = Math.atan2(-at.z, -at.x)
      const base = Math.hypot(dx, dz) > 0.5 ? Math.atan2(dz, dx) : sunward
      return base - L.lead + L.turn
    }
  }
}

/** Starts a landing from the camera's pose; without one (a shared link) it is already settled. */
export function createLanding(
  dest: Destination,
  scene: Scene,
  from: CameraPose | null,
  reduced = false,
): LandingRun {
  const at = placeOf(dest, scene)
  const cut = reduced || !from
  return {
    dest,
    t: cut ? 1 : 0,
    from: from ? relative(from, at) : null,
    side: settleSide(dest, scene, at, from),
    resting: 0,
    shipGone: cut,
    cardOpen: cut,
    settled: cut,
  }
}

function relative(p: CameraPose, at: Spot): CameraPose {
  return {
    px: p.px - at.x,
    py: p.py - at.y,
    pz: p.pz - at.z,
    lx: p.lx - at.x,
    ly: p.ly - at.y,
    lz: p.lz - at.z,
  }
}

/** The camera's place and aim for a destination at `at`, seen from the angle `theta` (F1). */
export function framePose(
  at: Spot,
  framing: Framing,
  theta: number,
  view: View,
  out: CameraPose,
): CameraPose {
  const { hole } = F
  const scale = view.phone ? F.phoneDistance : 1
  const d = !framing.hole
    ? Math.max(framing.radius * F.distance, framing.min) * scale
    : view.phone
      ? hole.phoneDistance
      : hole.distance
  const rise = framing.hole ? hole.rise : F.rise
  const cos = Math.cos(theta)
  const sin = Math.sin(theta)
  const flat = Math.cos(rise)
  const up = Math.sin(rise)
  out.px = at.x + cos * flat * d
  out.py = at.y + up * d
  out.pz = at.z + sin * flat * d
  const half = HALF * d
  // Aimed below it along the camera's own up, so it stands above a phone's sheet; and to its right,
  // so it stands left of a laptop's card.
  const raise = framing.hole
    ? view.phone
      ? hole.phoneRaise
      : hole.raise
    : view.phone
      ? F.phoneRaise
      : 0
  const down = raise * half
  const right = view.phone ? 0 : (framing.hole ? hole.shift : F.shift) * half * view.aspect
  out.lx = at.x + cos * up * down + sin * right
  out.ly = at.y - flat * down
  out.lz = at.z + sin * up * down - cos * right
  return out
}

const goal: CameraPose = { px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0 }
const mix = (a: number, b: number, k: number) => a + (b - a) * k

/**
 * Between a pose relative to `at` and a pose in the world: the camera swings around `at` instead of
 * crossing it, and the aim moves straight.
 */
function swing(from: CameraPose, to: CameraPose, at: Spot, k: number, out: CameraPose): void {
  const tx = to.px - at.x
  const tz = to.pz - at.z
  const a0 = Math.atan2(from.pz, from.px)
  const a = a0 + turnBetween(Math.atan2(tz, tx) - a0) * k
  const r = mix(Math.hypot(from.px, from.pz), Math.hypot(tx, tz), k)
  out.px = at.x + Math.cos(a) * r
  out.py = at.y + mix(from.py, to.py - at.y, k)
  out.pz = at.z + Math.sin(a) * r
  out.lx = at.x + mix(from.lx, to.lx - at.x, k)
  out.ly = at.y + mix(from.ly, to.ly - at.y, k)
  out.lz = at.z + mix(from.lz, to.lz - at.z, k)
}

/** Advances a landing and writes the camera's pose. Reduced motion finishes the swoop at once. */
export function stepLanding(
  run: LandingRun,
  seconds: number,
  ease: (t: number) => number,
  scene: Scene,
  view: View,
  reduced: boolean,
  out: CameraPose,
): void {
  const at = placeOf(run.dest, scene)
  if (run.settled && !reduced) run.resting += seconds
  if (!run.settled)
    run.t = reduced ? 1 : Math.min(1, run.t + (seconds * 1000) / motion.duration.land)
  run.shipGone ||= run.t >= L.shipGone
  run.cardOpen ||= run.t >= L.cardAt
  run.settled = run.t >= 1

  // All the way around, except where Earth would come in front: there it only sways.
  const { side } = run.dest.framing
  const sways = side === 'beside' || side === 'outward'
  const round = L.drift * run.resting
  const drift = sways ? L.lead * Math.sin(round / L.lead) : round
  const k = ease(run.t)
  const theta = reference(run.dest, scene, at) + run.side - L.turn * (1 - k) + drift
  framePose(at, run.dest.framing, theta, view, out)
  if (run.settled || !run.from) return
  Object.assign(goal, out)
  swing(run.from, goal, at, k, out)
}

export interface TakeOffRun {
  /** Toward `wanted`, the flight camera's pose now. True when it is there. */
  step: (
    seconds: number,
    ease: (t: number) => number,
    wanted: CameraPose,
    at: Spot,
    reduced: boolean,
    out: CameraPose,
  ) => boolean
}

/** Leaves from the camera's pose, seen from the destination at `at`. */
export function startTakeOff(pose: CameraPose, at: Spot): TakeOffRun {
  const from = relative(pose, at)
  let t = 0
  return {
    step: (seconds, ease, wanted, now, reduced, out) => {
      t = reduced ? 1 : Math.min(1, t + (seconds * 1000) / motion.duration.takeOff)
      swing(from, wanted, now, ease(t), out)
      return t >= 1
    },
  }
}

/**
 * Whether a body stands between the camera and the destination, so it steps out of view (FR-019).
 * The sun, Earth and the black hole never do; the caller leaves them out.
 */
export function blocksView(
  camera: CameraPose,
  at: Spot,
  body: Spot & { radius: number },
  pad = 0.5,
): boolean {
  const sx = at.x - camera.px
  const sy = at.y - camera.py
  const sz = at.z - camera.pz
  const bx = body.x - camera.px
  const by = body.y - camera.py
  const bz = body.z - camera.pz
  const t = (bx * sx + by * sy + bz * sz) / (sx * sx + sy * sy + sz * sz)
  if (t <= 0 || t >= 0.9) return false
  return Math.hypot(bx - sx * t, by - sy * t, bz - sz * t) < body.radius + pad
}
