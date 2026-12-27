// A sign's fall into the black hole's disk (D-055), shared by the hero's name and the void's words
// (feature 006, R6): a curve from its place to the disk's edge, then a spiral inward, while it
// stretches, shrinks and reddens. Screen pixels; pure, no garbage.

export interface Point {
  x: number
  y: number
}

/** The disk on screen: centre, its two axes as an ellipse, and the hole's radius. */
export interface DiskFrame {
  c: Point
  a: Point
  b: Point
  hole: number
}

export const createDiskFrame = (): DiskFrame => ({
  c: { x: 0, y: 0 },
  a: { x: 0, y: 0 },
  b: { x: 0, y: 0 },
  hole: 0,
})

/** A point on the disk's ellipse at angle `th` and radius `r` (1 = the outer edge). */
export function onDisk(E: DiskFrame, th: number, r: number, out: Point): Point {
  out.x = E.c.x + r * (E.a.x * Math.cos(th) + E.b.x * Math.sin(th))
  out.y = E.c.y + r * (E.a.y * Math.cos(th) + E.b.y * Math.sin(th))
  return out
}

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** One sign's fall. */
export interface Fall {
  /** The disk's centre when planned: a layout change replans the fall. */
  disk: Point
  from: Point
  control: Point
  edge: Point
  angle: number
  turn: 1 | -1
}

export const createFall = (): Fall => ({
  disk: { x: Number.NaN, y: 0 },
  from: { x: 0, y: 0 },
  control: { x: 0, y: 0 },
  edge: { x: 0, y: 0 },
  angle: 0,
  turn: 1,
})

const EDGE = 0.95
const _p: Point = { x: 0, y: 0 }

/** The same way in, from another place or to a disk that has moved. */
export function aimFall(x: number, y: number, E: DiskFrame, out: Fall): void {
  onDisk(E, out.angle, EDGE, out.edge)
  out.disk.x = E.c.x
  out.disk.y = E.c.y
  const length = Math.hypot(out.edge.x - x, out.edge.y - y)
  out.from.x = x
  out.from.y = y
  out.control.x = (x + out.edge.x) / 2
  out.control.y = (y + out.edge.y) / 2 - 0.22 * length
}

/** From (x, y) to the nearest place on the disk's edge, then around the way it is already going. */
export function planFall({ x, y }: Point, E: DiskFrame, out: Fall): void {
  let best = 0
  let bestDistance = Infinity
  for (let i = 0; i < 48; i++) {
    const th = (i / 48) * Math.PI * 2
    onDisk(E, th, EDGE, _p)
    const d = (_p.x - x) ** 2 + (_p.y - y) ** 2
    if (d < bestDistance) {
      bestDistance = d
      best = th
    }
  }
  out.angle = best
  aimFall(x, y, E, out)
  const tx = -E.a.x * Math.sin(best) + E.b.x * Math.cos(best)
  const ty = -E.a.y * Math.sin(best) + E.b.y * Math.cos(best)
  out.turn = tx * (out.edge.x - out.control.x) + ty * (out.edge.y - out.control.y) >= 0 ? 1 : -1
}

/** Where it is at `u` (0…1): the curve until 0.5, then the spiral. */
export function alongFall(fall: Fall, E: DiskFrame, u: number, out: Point): Point {
  if (u < 0.5) {
    const w = u / 0.5
    const a = (1 - w) ** 2
    const b = 2 * (1 - w) * w
    const c = w * w
    out.x = a * fall.from.x + b * fall.control.x + c * fall.edge.x
    out.y = a * fall.from.y + b * fall.control.y + c * fall.edge.y
    return out
  }
  const v = (u - 0.5) / 0.5
  return onDisk(E, fall.angle + fall.turn * v * 1.7 * Math.PI, EDGE - 0.8 * v, out)
}

/** From the share of its time (0…1) to how far along it is: slowly at first. */
export const fallEase = (linear: number) => linear ** 1.7

export const fallStretch = (u: number) => 1 + 1.6 * smooth(0.12, 0.75, u)
export const fallSize = (u: number) => 1 - 0.8 * smooth(0.22, 0.95, u)
export const fallAlpha = (u: number) => 1 - smooth(0.9, 1, u)
/** Which of the four colours, cream to red. */
export const fallStep = (u: number) => (u < 0.22 ? 0 : u < 0.45 ? 1 : u < 0.7 ? 2 : 3)

/** The angle of a step (dx, dy), turned so that a sign on it never stands on its head. */
export function upright(dx: number, dy: number): number {
  const angle = Math.atan2(dy, dx)
  if (angle > Math.PI / 2) return angle - Math.PI
  return angle < -Math.PI / 2 ? angle + Math.PI : angle
}
