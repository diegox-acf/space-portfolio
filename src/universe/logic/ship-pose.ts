import type { CameraView } from '../../state/journey-storage.ts'
import { createCameraRig, snapCamera } from './cameras.ts'

// Where the waiting ship will be on the screen (feature 008, data-model.md › Ship pose; research R7,
// R8), known before the solar system is there: the visitor's rocket flies to it in the launch.

/** The hull's rings in ship units: radius, and height along the ship's axis. */
export const HULL: readonly [number, number][] = [
  [0, -1.5],
  [0.3, -1.5],
  [0.44, -1.15],
  [0.52, -0.45],
  [0.5, 0.3],
  [0.42, 0.85],
  [0.27, 1.3],
  [0.1, 1.62],
  [0, 1.72],
]
/** One fin: distance from the axis, and height along it. There are three, one of them below. */
export const FIN: readonly [number, number][] = [
  [0.4, -0.45],
  [1.08, -1.72],
  [0.98, -1.95],
  [0.32, -1.42],
]
export const FIN_THICK = 0.1
export const SHIP_SCALE = 0.48

export interface ShipPose {
  /** The front of the hull, in px. */
  x: number
  y: number
  /** The way it points, in degrees; 0 is right. */
  angle: number
  /** From the front of the hull to its back, or to the side fins' ends when they reach farther. */
  length: number
  /** Between the side fins' tips. */
  span: number
}

const AROUND = 24
/** The side fins stand a third of a turn from the lower one, so 30° above the ship's sides. */
const SIDE = Math.PI / 6

/** The ship at rest, seen by the view's camera at rest. The lower fin and the flame don't count. */
export function shipPose(
  view: CameraView,
  heading: number,
  width: number,
  height: number,
): ShipPose {
  const rig = createCameraRig()
  snapCamera(rig, view, { x: 0, z: 0, heading, speed: 0 })
  // The camera's own axes, from the way it looks: how far it reaches, and how far on the level.
  const fx = rig.lx - rig.px
  const fy = rig.ly - rig.py
  const fz = rig.lz - rig.pz
  const level = Math.hypot(fx, fz)
  const reach = Math.hypot(level, fy)
  const zoom = height / 2 / Math.tan((rig.fov * Math.PI) / 360)
  const cos = Math.cos(heading) * SHIP_SCALE
  const sin = Math.sin(heading) * SHIP_SCALE
  /** A point of the ship, whose nose points along −z, on the screen. */
  const onScreen = (x: number, y: number, z: number) => {
    const dx = x * cos + z * sin - rig.px
    const dy = y * SHIP_SCALE - rig.py
    const dz = z * cos - x * sin - rig.pz
    const ahead = (dx * fx + dz * fz) / level
    const deep = (ahead * level + dy * fy) / reach
    return {
      x: width / 2 + ((dz * fx - dx * fz) / level / deep) * zoom,
      y: height / 2 - ((dy * level - ahead * fy) / reach / deep) * zoom,
    }
  }
  const nose = onScreen(0, 0, -HULL.at(-1)![1])
  const tail = onScreen(0, 0, -HULL[0]![1])
  const angle = Math.atan2(nose.y - tail.y, nose.x - tail.x)
  const ax = Math.cos(angle)
  const ay = Math.sin(angle)

  let front = -Infinity
  let back = Infinity
  for (const [r, h] of HULL)
    for (let i = 0; i < AROUND; i++) {
      const turn = (i / AROUND) * Math.PI * 2
      const p = onScreen(Math.cos(turn) * r, Math.sin(turn) * r, -h)
      const along = p.x * ax + p.y * ay
      front = Math.max(front, along)
      back = Math.min(back, along)
    }
  let least = Infinity
  let most = -Infinity
  for (const side of [-1, 1])
    for (const face of [-FIN_THICK / 2, FIN_THICK / 2])
      for (const [r, h] of FIN) {
        const out = Math.cos(SIDE) * r - Math.sin(SIDE) * face
        const p = onScreen(side * out, Math.sin(SIDE) * r + Math.cos(SIDE) * face, -h)
        const across = p.y * ax - p.x * ay
        back = Math.min(back, p.x * ax + p.y * ay)
        least = Math.min(least, across)
        most = Math.max(most, across)
      }
  // The front of the hull, on the ship's own axis.
  const beside = nose.y * ax - nose.x * ay
  return {
    x: front * ax - beside * ay,
    y: front * ay + beside * ax,
    angle: (angle * 180) / Math.PI,
    length: front - back,
    span: most - least,
  }
}
