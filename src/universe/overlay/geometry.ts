// Where the name and the disk are on screen, for the 2D overlays. Measured from the HTML wordmark
// (font, size, baseline) and projected from the black hole; reused objects, no per-frame garbage.
import { Vector3, type PerspectiveCamera } from 'three'
import type { BlackHole } from '../observatory/black-hole.ts'

/** One wordmark glyph on the stage, in CSS pixels from the stage's top left. */
export interface Glyph {
  spark: boolean
  char: string
  /** Centre. */
  x: number
  y: number
  width: number
  fontSize: number
  capHeight: number
  font: string
  /** The red print offset of the wordmark's shadow. */
  shadow: number
  /** The ✦'s scale from its 100-unit path. */
  scale: number
}

/** Cap height as a share of the font size, for the site's heavy sans (the study's). */
const CAP = 0.71

export function measureGlyphs(
  glyphs: readonly HTMLElement[],
  wordmark: HTMLElement,
  baseline: HTMLElement,
  origin: DOMRect,
): Glyph[] {
  const style = getComputedStyle(wordmark)
  const shadow = Number.parseFloat(/(-?[\d.]+)px/.exec(style.textShadow)?.[1] ?? '0')
  const base = baseline.getBoundingClientRect().top - origin.top
  return glyphs.map((el) => {
    const fontSize = Number.parseFloat(getComputedStyle(el).fontSize)
    const spark = el.querySelector('svg')
    if (spark) {
      const r = spark.getBoundingClientRect()
      return {
        spark: true,
        char: '',
        x: r.left - origin.left + r.width / 2,
        y: r.top - origin.top + r.height / 2,
        width: r.width,
        fontSize,
        capHeight: r.height,
        font: '',
        shadow,
        scale: r.width / 100,
      }
    }
    const r = el.getBoundingClientRect()
    const capHeight = fontSize * CAP
    return {
      spark: false,
      char: el.textContent ?? '',
      x: r.left - origin.left + r.width / 2,
      y: base - capHeight / 2,
      width: r.width,
      fontSize,
      capHeight,
      font: `${style.fontWeight} ${fontSize}px ${style.fontFamily}`,
      shadow,
      scale: 1,
    }
  })
}

interface Point {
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

const _c = new Vector3()
const _p = new Vector3()

function project(v: Vector3, camera: PerspectiveCamera, width: number, height: number, out: Point) {
  _p.copy(v).project(camera)
  out.x = ((_p.x + 1) / 2) * width
  out.y = ((1 - _p.y) / 2) * height
}

const _axis = new Vector3()
const _q = { x: 0, y: 0 }

export function diskFrame(
  bh: BlackHole,
  camera: PerspectiveCamera,
  width: number,
  height: number,
  out: DiskFrame,
) {
  const s = bh.group.scale.x
  _c.copy(bh.group.position)
  project(_c, camera, width, height, out.c)
  _axis
    .set(1, 0, 0)
    .applyQuaternion(bh.tilt.quaternion)
    .multiplyScalar(bh.outer * s)
    .add(_c)
  project(_axis, camera, width, height, _q)
  out.a.x = _q.x - out.c.x
  out.a.y = _q.y - out.c.y
  _axis
    .set(0, 1, 0)
    .applyQuaternion(bh.tilt.quaternion)
    .multiplyScalar(bh.outer * s)
    .add(_c)
  project(_axis, camera, width, height, _q)
  out.b.x = _q.x - out.c.x
  out.b.y = _q.y - out.c.y
  _axis.set(bh.hole * s, 0, 0).add(_c)
  project(_axis, camera, width, height, _q)
  out.hole = Math.hypot(_q.x - out.c.x, _q.y - out.c.y)
}

/** A point on the disk's ellipse at angle `th` and radius `r` (1 = the outer edge). */
export function onDisk(E: DiskFrame, th: number, r: number, out: Point): Point {
  out.x = E.c.x + r * (E.a.x * Math.cos(th) + E.b.x * Math.sin(th))
  out.y = E.c.y + r * (E.a.y * Math.cos(th) + E.b.y * Math.sin(th))
  return out
}
