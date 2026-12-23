import { motion } from '../../../tokens/generated/tokens.ts'
import type { CameraView } from '../../state/journey-storage.ts'
import { wrap } from './flight.ts'

// The three flight cameras (D-073; contracts/controls.md › Camera views). Top-down keeps north up;
// the chase views turn with the ship. Following is frame-rate independent.

const C = motion.cameras
const ORDER: readonly CameraView[] = ['top', 'chase', 'high']

export function nextView(view: CameraView): CameraView {
  return ORDER[(ORDER.indexOf(view) + 1) % ORDER.length] ?? 'high'
}

export interface CameraPose {
  px: number
  py: number
  pz: number
  lx: number
  ly: number
  lz: number
}

export interface CameraRig extends CameraPose {
  fov: number
  /** The heading the chase views follow, lagging the ship's. */
  yaw: number
}

type Ship = { x: number; z: number; heading: number; speed: number }

const pace = (speed: number) => Math.min(1, Math.abs(speed) / motion.flight.boostMax)

/** Where a view wants the camera, for a ship and the yaw it follows. */
export function wantedPose<T extends CameraPose>(
  view: CameraView,
  ship: Ship,
  yaw: number,
  speed: number,
  out: T,
): T {
  const f = pace(speed)
  if (view === 'top') {
    const h = C.top.height + f * C.top.rise
    out.px = ship.x
    out.py = h
    out.pz = ship.z + h * C.top.back
    out.lx = ship.x
    out.ly = 0
    out.lz = ship.z
    return out
  }
  const v = view === 'chase' ? C.chase : C.high
  const d = v.distance + f * v.pull
  const fx = -Math.sin(yaw)
  const fz = -Math.cos(yaw)
  out.px = ship.x - fx * d
  out.py = d * v.up
  out.pz = ship.z - fz * d
  out.lx = ship.x + fx * v.ahead
  out.ly = 0
  out.lz = ship.z + fz * v.ahead
  return out
}

export function createCameraRig(): CameraRig {
  return { px: 0, py: C.top.height, pz: 0, lx: 0, ly: 0, lz: 0, fov: C.fov, yaw: 0 }
}

/** Puts the rig on the view's pose at once (a view change under reduced motion, a reveal). */
export function snapCamera(rig: CameraRig, view: CameraView, ship: Ship): void {
  rig.yaw = ship.heading
  wantedPose(view, ship, rig.yaw, ship.speed, rig)
  rig.fov = C.fov
}

const want: CameraPose = { px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0 }

/** Eases the rig toward the view's pose. */
export function stepCamera(
  rig: CameraRig,
  view: CameraView,
  ship: Ship,
  seconds: number,
  reduced: boolean,
): void {
  rig.yaw += wrap(ship.heading - rig.yaw) * (1 - Math.exp(-C.yaw * seconds))
  wantedPose(view, ship, rig.yaw, ship.speed, want)
  const k = 1 - Math.exp(-C.follow * seconds)
  const l = 1 - Math.exp(-C.look * seconds)
  rig.px += (want.px - rig.px) * k
  rig.py += (want.py - rig.py) * k
  rig.pz += (want.pz - rig.pz) * k
  rig.lx += (want.lx - rig.lx) * l
  rig.ly += (want.ly - rig.ly) * l
  rig.lz += (want.lz - rig.lz) * l
  const fov = reduced ? C.fov : C.fov + pace(ship.speed) * C.fovWiden
  rig.fov += (fov - rig.fov) * k
}
