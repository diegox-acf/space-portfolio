// A fed text on its way into the black hole (feature 006, pick E2): it hangs beside the hole for half
// a second, then goes in like a noodle, as one line, its left end first. Screen pixels; pure.
import { motion } from '../../../tokens/generated/tokens.ts'
import { onDisk, smooth, type DiskFrame, type Point } from './fall-path.ts'

const N = motion.void.noodle
/** Points along the text's line, the curve to the disk's left side, and the spiral. */
const LINE = 20
const CURVE = 30
const SPIRAL = 90
const POINTS = LINE + CURVE + SPIRAL + 1
/** Per point: x, y, how far in it is (0 on the line, .5 at the disk, 1 gone), pixels so far. */
const STRIDE = 4

export interface Noodle {
  path: Float32Array
  /** The whole way, in pixels. */
  length: number
  /** Seconds since it was fed. */
  t: number
  /** Where each sign is on the way, in pixels, from left to right in the text. */
  at: Float32Array
}

/** `xs`: the signs' centres, from left to right. */
export function createNoodle(xs: readonly number[]): Noodle {
  const right = xs.at(-1) ?? 0
  return {
    path: new Float32Array(POINTS * STRIDE),
    length: 0,
    t: 0,
    at: Float32Array.from(xs, (x) => right - x),
  }
}

const _p: Point = { x: 0, y: 0 }

/** Writes point `n` of the way; returns how long the way is up to there. */
function put(path: Float32Array, n: number, x: number, y: number, k: number): number {
  const i = n * STRIDE
  const length =
    i > 0 ? path[i - 1]! + Math.hypot(x - path[i - STRIDE]!, y - path[i - STRIDE + 1]!) : 0
  path[i] = x
  path[i + 1] = y
  path[i + 2] = k
  path[i + 3] = length
  return length
}

/** Lays the way from a line of text at height `y`, from `right` to `left`, into the disk. */
export function layNoodle(noodle: Noodle, E: DiskFrame, left: number, right: number, y: number) {
  const { path } = noodle
  const mouth = onDisk(E, Math.PI, 0.96, _p)
  const mx = mouth.x
  const my = mouth.y
  const from = Math.max(right, left + 1)
  // Out to the left of both, so the line bends down in one round curve.
  const bend = Math.min(left, mx) - Math.abs(my - y) * 0.42
  let n = 0
  for (let i = 0; i <= LINE; i++) put(path, n++, from + ((left - from) * i) / LINE, y, 0)
  for (let i = 1; i <= CURVE; i++) {
    const t = i / CURVE
    const q = 1 - t
    const a = q * q * q
    const b = 3 * q * q * t
    const c = 3 * q * t * t
    const d = t * t * t
    put(path, n++, a * left + (b + c) * bend + d * mx, (a + b) * y + (c + d) * my, t * 0.5)
  }
  for (let i = 1; i <= SPIRAL; i++) {
    const t = i / SPIRAL
    onDisk(E, Math.PI + t * 1.9 * Math.PI, 0.96 - 0.76 * t, _p)
    noodle.length = put(path, n++, _p.x, _p.y, 0.5 + t * 0.5)
  }
}

/** Where a sign is, how far in, and which way the noodle runs there. */
export interface OnNoodle extends Point {
  k: number
  angle: number
}

export function alongNoodle({ path }: Noodle, s: number, out: OnNoodle): OnNoodle {
  let a = 0
  let b = POINTS - 1
  while (b - a > 1) {
    const middle = (a + b) >> 1
    if (path[middle * STRIDE + 3]! <= s) a = middle
    else b = middle
  }
  const i = a * STRIDE
  const j = b * STRIDE
  const step = path[j + 3]! - path[i + 3]!
  const f = step > 0 ? Math.min(1, Math.max(0, (s - path[i + 3]!) / step)) : 0
  const dx = path[j]! - path[i]!
  const dy = path[j + 1]! - path[i + 1]!
  out.x = path[i]! + dx * f
  out.y = path[i + 1]! + dy * f
  out.k = path[i + 2]! + (path[j + 2]! - path[i + 2]!) * f
  // The way runs right to left along the text, so a sign on it faces the other way.
  out.angle = Math.atan2(-dy, -dx)
  return out
}

const _at: OnNoodle = { x: 0, y: 0, k: 0, angle: 0 }

/** Advances it; true once all of it is gone, at the latest after `duration.meal` (FR-012). */
export function stepNoodle(noodle: Noodle, seconds: number): boolean {
  noodle.t += seconds
  const { t, at, length } = noodle
  if (t * 1000 >= motion.duration.meal) return true
  const going = Math.max(0, (t * 1000 - N.hold) / N.travel)
  const speed = (length / N.reach) * going ** N.power
  let left = false
  for (let i = 0; i < at.length; i++) {
    // The farther in, the faster: it stretches from its front end.
    at[i]! += speed * seconds * (1 + N.hurry * alongNoodle(noodle, at[i]!, _at).k)
    if (at[i]! < length) left = true
  }
  return !left
}

export const noodleStretch = (k: number) => 1 + 1.5 * smooth(0.3, 0.95, k)
export const noodleSize = (k: number) => 1 - 0.74 * smooth(0.35, 0.98, k)
export const noodleStep = (k: number) => (k < 0.4 ? 0 : k < 0.6 ? 1 : k < 0.8 ? 2 : 3)
export const noodleAlpha = (k: number, t: number) =>
  (1 - smooth(0.93, 1, k)) * smooth(0, N.fadeIn / 1000, t)

/** Under reduced motion a text hangs still, then fades: its opacity at `t` seconds, 0 once gone. */
export const calmAlpha = (t: number) =>
  1 - Math.min(1, Math.max(0, (t * 1000 - N.calm) / motion.duration.reduced))
