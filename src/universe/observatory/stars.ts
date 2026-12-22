// Two star fields, one `Points` each (r3f-scene skill): far and near, at the parallax depths.
// Counts come from the tier (data-model.md › Device tier); a seeded random keeps the sky the same
// across resizes.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Points,
  ShaderMaterial,
  Vector3,
  type Group,
  type PerspectiveCamera,
} from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import type { RunningTier } from '../../state/universe-types.ts'
import { DEPTH, at } from './layout.ts'

/** Stars per field and tier: about 1.6k in all, half on the low tier. */
export const STARS: Record<RunningTier, { far: number; near: number }> = {
  high: { far: 1400, near: 200 },
  medium: { far: 1400, near: 200 },
  low: { far: 700, near: 100 },
}

const vertexShader = /* glsl */ `
  attribute float size;
  uniform float dpr;
  void main() {
    gl_PointSize = size * dpr;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const fragmentShader = /* glsl */ `
  uniform vec3 color;
  void main() {
    if (length(gl_PointCoord - .5) > .5) discard;
    gl_FragColor = vec4(color, .85);
    #include <colorspace_fragment>
  }
`

/** A small seeded random (mulberry32), so the same tier draws the same sky. */
function random(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let r = Math.imul(a ^ (a >>> 15), 1 | a)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function field(
  camera: PerspectiveCamera,
  depth: number,
  count: number,
  [min, max]: [number, number],
  seed: number,
  dpr: number,
) {
  const next = random(seed)
  const positions = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const v = new Vector3()
  for (let i = 0; i < count; i++) {
    at(camera, depth, -0.12 + next() * 1.24, -0.08 + next(), v)
    positions.set([v.x, v.y, v.z], i * 3)
    sizes[i] = min + next() * (max - min)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('size', new BufferAttribute(sizes, 1))
  const material = new ShaderMaterial({
    uniforms: { color: { value: new Color(palette.cream) }, dpr: { value: dpr } },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
  })
  return new Points(geometry, material)
}

/** Replaces the fields in `group` for this camera and tier. */
export function buildStars(
  group: Group,
  camera: PerspectiveCamera,
  tier: RunningTier,
  dpr: number,
) {
  clearPoints(group)
  const { far, near } = STARS[tier]
  group.add(
    field(camera, DEPTH.farStars, far, [1.2, 2.4], 7, dpr),
    field(camera, DEPTH.nearStars, near, [2.6, 4.2], 11, dpr),
  )
}

export function clearPoints(group: Group) {
  for (const child of [...group.children]) {
    if (child instanceof Points) {
      child.geometry.dispose()
      ;(child.material as ShaderMaterial).dispose()
    }
    group.remove(child)
  }
}
