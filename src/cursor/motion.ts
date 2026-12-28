// How the rocket moves (data-model.md › Rocket): what follows the nose gently. The nose itself is
// written in the mouse's own event (index.ts); nothing here may delay it (FR-002). The study's shares
// per frame are scaled by the frame's real time, so every screen shows the same movement.
import type { Hole } from '../state/pointer-store.ts'
import { motion } from '../../tokens/generated/tokens.ts'

const C = motion.cursor
const RAD = Math.PI / 180

export interface Dot {
  x: number
  y: number
  /** When it was left behind. */
  at: number
}

export interface Rocket {
  /** Where the nose was in the last frame. */
  x: number
  y: number
  /** Smoothed speed, px/s. */
  vx: number
  vy: number
  /** Degrees; 0 points right. */
  angle: number
  /** The flame's length, 0 to `flame.max`. */
  flame: number
  /** Its size while it ducks under a press. */
  press: number
  /** Stretched toward a black hole: its length and its width, 1 at rest. */
  long: number
  wide: number
  /** A ring of places: the oldest is used again. */
  dots: Dot[]
  /** The place the next dot takes. */
  next: number
}

/** One frame as the pointer sees it. */
export interface Moment {
  now: number
  x: number
  y: number
  /** When the mouse last moved. */
  movedAt: number
  /** The rocket shows and isn't docked. */
  free: boolean
  /** Reduced motion. */
  calm: boolean
  /** The black hole that may pull it here, if any. */
  hole: Hole | null
}

export function createRocket(x = 0, y = 0): Rocket {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: C.rest,
    flame: 0,
    press: 1,
    long: 1,
    wide: 1,
    dots: Array.from({ length: C.trail.dots }, () => ({ x: 0, y: 0, at: -Infinity })),
    next: 0,
  }
}

/** Puts it down at rest somewhere else: no trail or turn leads there. */
export function putDown(rocket: Rocket, x: number, y: number): void {
  Object.assign(rocket, { x, y, vx: 0, vy: 0, angle: C.rest, flame: 0, press: 1, long: 1, wide: 1 })
  for (const dot of rocket.dots) dot.at = -Infinity
}

export function press(rocket: Rocket): void {
  rocket.press = C.press.to
}

/** `share` of the way in 1/60 s, as a share of the way in `ms`. */
const over = (share: number, ms: number) => 1 - (1 - share) ** ((ms * 60) / 1000)
/** From `a` to `b` the short way round, −180 to 180. */
const between = (a: number, b: number) => ((((b - a + 180) % 360) + 360) % 360) - 180

/** How near the hole is: 0 at the edge of its reach and beyond, 1 at its centre. */
const nearness = ({ hole, x, y }: Moment) =>
  hole ? Math.max(0, 1 - Math.hypot(hole.x - x, hole.y - y) / hole.reach) : 0
/** The way to the hole in degrees; on its very centre there is none, so the rocket keeps its own. */
const toward = ({ hole, x, y }: Moment, own: number) =>
  hole && Math.hypot(hole.x - x, hole.y - y) >= 1 ? Math.atan2(hole.y - y, hole.x - x) / RAD : own

/** Advances everything but the nose by `ms`, and takes over the nose's new place. */
export function stepRocket(rocket: Rocket, moment: Moment, ms: number): void {
  const { now, x, y, movedAt, free, calm } = moment
  if (calm || ms <= 0) {
    if (calm) putDown(rocket, x, y)
    return
  }
  const smooth = over(C.speed, ms)
  rocket.vx += (((x - rocket.x) * 1000) / ms - rocket.vx) * smooth
  rocket.vy += (((y - rocket.y) * 1000) / ms - rocket.vy) * smooth
  rocket.x = x
  rocket.y = y
  const speed = Math.hypot(rocket.vx, rocket.vy)

  let to: number = C.rest
  const near = nearness(moment)
  if (near > 0) to = toward(moment, rocket.angle)
  else if (free && speed > C.flyFrom) to = Math.atan2(rocket.vy, rocket.vx) / RAD
  else if (free && now - movedAt < C.keep) to = rocket.angle
  const follow = over(C.turn, ms)
  rocket.angle = between(0, rocket.angle + between(rocket.angle, to) * follow)
  rocket.long += (1 + C.pull.long * near - rocket.long) * follow
  rocket.wide += (1 - C.pull.thin * near - rocket.wide) * follow

  const burn = free ? Math.min(C.flame.max, speed / C.flame.full) : 0
  rocket.flame += (burn - rocket.flame) * over(C.flame.ease, ms)
  rocket.press += (1 - rocket.press) * over(C.press.back, ms)

  if (free && speed > C.trail.from) leaveDot(rocket, now)
}

function leaveDot(rocket: Rocket, now: number): void {
  const { dots, angle } = rocket
  const x = rocket.x - Math.cos(angle * RAD) * C.trail.behind
  const y = rocket.y - Math.sin(angle * RAD) * C.trail.behind
  const last = dots[(rocket.next + dots.length - 1) % dots.length]!
  if (now - last.at < C.trail.gone && Math.hypot(x - last.x, y - last.y) < C.trail.every) return
  Object.assign(dots[rocket.next]!, { x, y, at: now })
  rocket.next = (rocket.next + 1) % dots.length
}

/** Nothing would change any more, so no frame is needed (FR-022). */
export function settled(rocket: Rocket, moment: Moment): boolean {
  const { now, x, y, movedAt, free, calm } = moment
  const near = calm ? 0 : nearness(moment)
  const to = near > 0 ? toward(moment, rocket.angle) : C.rest
  return (
    rocket.x === x &&
    rocket.y === y &&
    Math.abs(between(rocket.angle, to)) < 0.1 &&
    Math.abs(1 + C.pull.long * near - rocket.long) < 0.005 &&
    Math.abs(1 - C.pull.thin * near - rocket.wide) < 0.005 &&
    rocket.flame < 0.005 &&
    rocket.press > 0.995 &&
    Math.hypot(rocket.vx, rocket.vy) < 1 &&
    (calm || !free || now - movedAt >= C.keep) &&
    rocket.dots.every((dot) => now - dot.at >= C.trail.gone)
  )
}
