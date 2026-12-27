import { motion } from '../../../tokens/generated/tokens.ts'
import { BODIES, type BodyId } from '../system/bodies.ts'
import type { CameraPose } from './cameras.ts'
import { ROCK_AROUND, TRAIL_AROUND, trailReach } from './comet.ts'
import type { Places, Spot } from './places.ts'

// What steps out of view for the landed comet (D-127, D-129; data-model.md › In the way): everything
// that touches the space between the camera and the rock or its trail. Pure.

/** The space to keep clear, from the camera to the comet; `on` only while landed there. */
export interface ClearView {
  on: boolean
  /** The camera. */
  cx: number
  cy: number
  cz: number
  /** From the camera to the rock. */
  rx: number
  ry: number
  rz: number
  /** From the rock to the trail's end. */
  tx: number
  tz: number
}

export const createClearView = (): ClearView => ({
  on: false,
  cx: 0,
  cy: 0,
  cz: 0,
  rx: 0,
  ry: 0,
  rz: 0,
  tx: 0,
  tz: 0,
})

/** Aims it at the comet at `at`, whose trail points away from the sun. */
export function clearFor(view: ClearView, camera: CameraPose, at: Spot): void {
  const long = trailReach(at.x, at.z)
  const far = Math.hypot(at.x, at.z)
  view.on = true
  view.cx = camera.px
  view.cy = camera.py
  view.cz = camera.pz
  view.rx = at.x - camera.px
  view.ry = at.y - camera.py
  view.rz = at.z - camera.pz
  view.tx = (at.x / far) * long
  view.tz = (at.z / far) * long
}

/** Kept clear around it, so a thing is gone before it covers anything. */
const PAD = 0.25

/** Whether a ball at (x, y, z) touches the space kept clear. */
export function inTheWay(view: ClearView, x: number, y: number, z: number, radius: number) {
  if (!view.on) return false
  const { rx, ry, rz, tx, tz } = view
  const bx = x - view.cx
  const by = y - view.cy
  const bz = z - view.cz
  // The place on the comet it stands in front of: b ≈ t · (rock + k · trail).
  const rr = rx * rx + ry * ry + rz * rz
  const rt = rx * tx + rz * tz
  const tt = tx * tx + tz * tz
  const br = bx * rx + by * ry + bz * rz
  const bt = bx * tx + bz * tz
  const det = rr * tt - rt * rt
  const a = det > 1e-9 ? (br * tt - bt * rt) / det : br / rr
  const b = det > 1e-9 ? (bt * rr - br * rt) / det : 0
  const k = a > 1e-9 ? Math.min(1, Math.max(0, b / a)) : 0
  const px = rx + tx * k
  const pz = rz + tz * k
  const pp = px * px + ry * ry + pz * pz
  const t = (bx * px + by * ry + bz * pz) / pp
  // Well behind the comet it covers nothing. Just behind, it may still stand in front of the part of
  // the trail beside it, which runs away from the camera (0.95 rad: by more than it runs aside).
  if (t >= 1 + (2 * (radius + PAD)) / Math.sqrt(pp)) return false
  const near = Math.min(1, Math.max(0, t))
  const half = Math.max(
    TRAIL_AROUND * (1 - k),
    k * Math.hypot(tx, tz) < ROCK_AROUND ? ROCK_AROUND : 0,
  )
  const reach = radius + PAD + half * near
  return Math.hypot(bx - px * near, by - ry * near, bz - pz * near) < reach
}

/** Every body with how far it reaches, rings included. */
const REACH = (Object.keys(BODIES) as BodyId[]).map(
  (id) => [id, BODIES[id].size * Math.max(1, ...BODIES[id].rings.map((ring) => ring[1]))] as const,
)

/** Adds the bodies in the way to `hidden`: Earth too, here only (D-127). */
export function hideInTheWay(view: ClearView, bodies: Places['bodies'], hidden: Set<BodyId>): void {
  for (const [id, reach] of REACH) {
    const { x, y, z } = bodies[id]
    if (inTheWay(view, x, y, z, reach)) hidden.add(id)
  }
}

/**
 * The size (0…1) of a thing that is or isn't in the way, `dt` seconds later. While time stands still
 * (behind a page that is still loading) it is there at once, so nothing shrinks as the picture opens.
 */
export function stepAside(size: number, away: boolean, dt: number, reduced: boolean): number {
  if (reduced || dt === 0) return away ? 0 : 1
  const step = (dt * 1000) / motion.comet.aside
  return away ? Math.max(0, size - step) : Math.min(1, size + step)
}

/** The sizes of `count` things that can step aside, each kept from frame to frame. */
export function createAsides(count: number) {
  const sizes = new Float32Array(count).fill(1)
  /** The size of thing `i` now. */
  return (i: number, away: boolean, dt: number, reduced: boolean): number =>
    (sizes[i] = stepAside(sizes[i]!, away, dt, reduced))
}
