// The asteroid (D-055, D-125, D-126): the rough rock and the proportions of its three-band trail. One
// source for both places that show it: the hero, where it brings the name back, and the comet.
import { IcosahedronGeometry, Vector3, type BufferGeometry } from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import { track } from './toon.ts'

/** The rock, about one unit around. */
export function rockGeometry(): BufferGeometry {
  const geometry = track(new IcosahedronGeometry(1, 1))
  const position = geometry.getAttribute('position')
  const v = new Vector3()
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).normalize()
    const n =
      1 +
      0.2 * Math.sin(v.x * 4.1 + 1.3) * Math.cos(v.y * 3.7) +
      0.12 * Math.sin(v.z * 5.3 + v.x * 2.1)
    position.setXYZ(i, v.x * n * 1.15, v.y * n * 0.9, v.z * n)
  }
  geometry.computeVertexNormals()
  return geometry
}

/** Its farthest point from the middle, with the bumps. */
export const ROCK_REACH = 1.3

/** The rock's ink outline, as a share of its radius. */
export const ROCK_OUTLINE = 0.09

/** The trail's bands, outermost first: half-width as a share of the rock, length of the trail. */
export const TRAIL_BANDS = [
  { half: 0.95, length: 1, color: palette.orange },
  { half: 0.62, length: 0.78, color: palette.sun },
  { half: 0.3, length: 0.55, color: palette.cream },
] as const

/** The outer band's ink edge, as a share of the rock's radius. */
export const TRAIL_EDGE = 0.07
