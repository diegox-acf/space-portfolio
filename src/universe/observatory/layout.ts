// Where everything sits: placed by where it should land on screen (the study's LAYOUT, research
// R9). Depths give the parallax factors of motion.md: factor = hill depth ÷ depth.
import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { layout as layoutTokens, motion } from '../../../tokens/generated/tokens.ts'

export type LayoutName = 'laptop' | 'phone'

export interface Layout {
  /** The black hole's centre, as fractions of the stage width and height. */
  blackHole: readonly [number, number]
  /** The disk's width as a fraction of the stage width. */
  disk: number
  /** The observatory's x, as a fraction of the stage width. */
  observatory: number
  /** The ridge's height, as a fraction of the stage height from the top. */
  ridge: number
  /** The dome's width, as a fraction of the stage width. */
  dome: number
}

export const LAYOUT: Record<LayoutName, Layout> = {
  laptop: { blackHole: [0.73, 0.27], disk: 0.41, observatory: 0.86, ridge: 0.86, dome: 0.075 },
  phone: { blackHole: [0.5, 0.2], disk: 0.94, observatory: 0.8, ridge: 0.73, dome: 0.15 },
}

const HILL = 12
const factor = motion.parallax.factor
export const DEPTH = {
  hill: HILL,
  name: HILL / factor.name,
  blackHole: HILL / factor.blackHole,
  nearStars: HILL / factor.nearStars,
  farStars: HILL / factor.farStars,
} as const

/** The arrangement switches at the site's laptop breakpoint, without a reload. */
export const layoutFor = (width: number): LayoutName =>
  width >= layoutTokens.breakpoint.laptop ? 'laptop' : 'phone'

export const halfHeight = (camera: PerspectiveCamera, depth: number) =>
  depth * Math.tan(MathUtils.degToRad(camera.fov / 2))
export const halfWidth = (camera: PerspectiveCamera, depth: number) =>
  halfHeight(camera, depth) * camera.aspect

/** The point at `depth` in front of a camera at the origin that lands at screen fraction (sx, sy). */
export function at(
  camera: PerspectiveCamera,
  depth: number,
  sx: number,
  sy: number,
  out = new Vector3(),
): Vector3 {
  return out.set(
    (sx - 0.5) * 2 * halfWidth(camera, depth),
    (0.5 - sy) * 2 * halfHeight(camera, depth),
    -depth,
  )
}
