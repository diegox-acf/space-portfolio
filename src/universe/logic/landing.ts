import { motion } from '../../../tokens/generated/tokens.ts'
import type { CameraPose } from './cameras.ts'
import { ROCK_AROUND, trailReach } from './comet.ts'
import { freeArea } from './free-area.ts'
import type { Places, Spot } from './places.ts'
import type { Placed } from './range.ts'
import type { Framing, LandingPlace } from './world.ts'

// The landing camera (data-model.md › Framing, research R6): a swoop into a slow orbit around the
// destination, framed as F1 (D-087), and the way back to the flight camera. Pure: the scene steps it
// and applies the pose. Every angle is on the flight plane, around the destination.

const L = motion.landing
const F = motion.framing
const HALF = Math.tan((motion.cameras.fov * Math.PI) / 360)
/** The Moon's mission is seen from this far around from Earth, so Earth isn't behind it. */
const BESIDE_MOON = 1.3

export interface View {
  aspect: number
  /** A sheet at the bottom instead of a card on the right. */
  phone: boolean
  /** The screen, in px. */
  width: number
  height: number
}

export interface Scene {
  places: Places
  /** The black hole in its own area, where the ship lands at it (feature 006). */
  beside?: Placed
}

export interface LandingRun {
  dest: LandingPlace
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
const placeOf = (d: LandingPlace, { places, beside }: Scene) =>
  beside?.id === d.id
    ? beside
    : places.planet.id === d.id
      ? places.planet
      : places.placed.find((p) => p.id === d.id)!

/**
 * The direction a place's view turns with: the sun's for Earth, Earth's for the Moon, outward for
 * the station (which circles Earth every 40 seconds). The rest keep their side; the comet has a view
 * of its own (`aheadPose`).
 */
function reference(d: LandingPlace, scene: Scene, at: Spot): number {
  const { earth } = scene.places.bodies
  switch (d.framing.side) {
    case 'sunlit':
      return Math.atan2(-at.z, -at.x)
    case 'outward':
      return Math.atan2(at.z - earth.z, at.x - earth.x)
    case 'beside':
      return Math.atan2(earth.z - at.z, earth.x - at.x)
    case 'approach':
    case 'ahead':
      return 0
  }
}

/** The angle to settle at, from the reference. */
function settleSide(d: LandingPlace, scene: Scene, at: Spot, from: CameraPose | null): number {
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
      return -BESIDE_MOON
    case 'outward':
    case 'ahead':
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
  dest: LandingPlace,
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

// The comet from ahead (D-127, research R3). Along the picture's x, or its y, the rock (`AROUND` in
// every direction) and the trail's end must both lie between the free area's two edges. Each edge is
// a slope from the camera, so the nearest distance at which both fit is one fraction.
const A = F.ahead
const AROUND = ROCK_AROUND

/** The nearest distance for a trail's end `q` aside and `deep` behind, between slopes `lo` and `hi`. */
const fits = (q: number, deep: number, lo: number, hi: number) =>
  Math.max(
    (2 * AROUND) / (hi - lo),
    (q > 0 ? q + AROUND - hi * deep : -q + AROUND + lo * deep) / (hi - lo),
  )
/** How far aside the camera then stands, with the spare room split evenly. */
const middle = (q: number, deep: number, lo: number, hi: number, d: number) =>
  (Math.min(-AROUND - lo * d, q - lo * (d + deep)) +
    Math.max(AROUND - hi * d, q - hi * (d + deep))) /
  2

const free = { left: 0, top: 0, right: 0, bottom: 0 }
/** The trail's end in the picture seen from `turn`: aside, up and deeper than the rock. */
const end = { x: 0, y: 0, deep: 0 }
function trailEnd(turn: number, long: number): void {
  end.x = Math.cos(turn) * long
  end.y = Math.sin(turn) * Math.sin(A.rise) * long
  end.deep = Math.sin(turn) * Math.cos(A.rise) * long
}

/** The camera for the comet at `at`, swayed by `sway` from its place ahead of it. */
export function aheadPose(at: Spot, sway: number, view: View, out: CameraPose): CameraPose {
  freeArea(view.width, view.height, free)
  const slope = (HALF * 2) / view.height
  const left = (free.left - view.width / 2) * slope
  const right = (free.right - view.width / 2) * slope
  const bottom = (view.height / 2 - free.bottom) * slope
  const top = (view.height / 2 - free.top) * slope
  const long = trailReach(at.x, at.z)
  // One distance for the whole sway, or the picture would seem to breathe.
  let d: number = F.min
  for (let i = -1; i <= 1; i++) {
    trailEnd(A.turn + i * A.sway, long)
    d = Math.max(d, fits(end.x, end.deep, left, right), fits(end.y, end.deep, bottom, top))
  }
  const turn = A.turn + sway
  trailEnd(turn, long)
  const aside = middle(end.x, end.deep, left, right, d)
  const above = middle(end.y, end.deep, bottom, top, d)

  // Away from the sun, and the flank it is seen from: both on the flight plane.
  const far = Math.hypot(at.x, at.z)
  const ax = at.x / far
  const az = at.z / far
  const flat = Math.cos(A.rise)
  const up = Math.sin(A.rise)
  // From the comet to the camera, without the shift; then the picture's right.
  const hx = -az * Math.cos(turn) - ax * Math.sin(turn)
  const hz = ax * Math.cos(turn) - az * Math.sin(turn)
  const rx = hz
  const rz = -hx
  out.px = at.x + hx * flat * d + rx * aside - hx * up * above
  out.py = at.y + up * d + flat * above
  out.pz = at.z + hz * flat * d + rz * aside - hz * up * above
  out.lx = out.px - hx * flat * d
  out.ly = out.py - up * d
  out.lz = out.pz - hz * flat * d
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
  if (side === 'ahead') aheadPose(at, A.sway * Math.sin(round / A.sway), view, out)
  else {
    const theta = reference(run.dest, scene, at) + run.side - L.turn * (1 - k) + drift
    framePose(at, run.dest.framing, theta, view, out)
  }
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
