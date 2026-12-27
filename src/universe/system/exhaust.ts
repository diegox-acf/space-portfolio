// The halftone exhaust: dots that shrink behind the ship, one point set (the flight study).
import { BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial, Vector3 } from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import { shared, track } from '../materials/toon.ts'
import { seeded } from '../logic/random.ts'

const COUNT = 56
/** Seconds between dots, a dot's life, and its starting size. */
const EVERY = 0.03
const LIFE = 0.9
const SIZE = 0.36

const vertexShader = /* glsl */ `
  attribute float size;
  uniform float dpr;
  uniform float scale;
  varying float vS;
  void main() {
    vS = size;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = size * dpr * scale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`
const fragmentShader = /* glsl */ `
  uniform vec3 c0;
  uniform vec3 c1;
  uniform vec3 ink;
  varying float vS;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5 || vS <= 0.0) discard;
    vec3 c = d > 0.38 ? ink : (vS > 0.22 ? c0 : c1);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`

export interface Exhaust {
  object: Points
  /** Every frame: a new dot from `tip` while thrusting, older dots shrink. */
  step: (dt: number, thrusting: boolean, tip: Vector3) => void
  /** No dots left behind: the ship is somewhere else now. */
  clear: () => void
  /** Pixels per world unit at one unit away: the canvas height over the field of view. */
  setScale: (dpr: number, pixelsPerUnit: number) => void
}

export function createExhaust(): Exhaust {
  const positions = new Float32Array(COUNT * 3)
  const sizes = new Float32Array(COUNT)
  const age = new Float32Array(COUNT).fill(LIFE * 10)
  const geometry = track(new BufferGeometry())
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('size', new BufferAttribute(sizes, 1))
  const material = shared(
    'system:exhaust',
    () =>
      new ShaderMaterial({
        uniforms: {
          dpr: { value: 1 },
          scale: { value: 1 },
          c0: { value: new Color(palette.sun) },
          c1: { value: new Color(palette.orange) },
          ink: { value: new Color(palette.ink) },
        },
        vertexShader,
        fragmentShader,
      }),
  )
  const points = new Points(geometry, material)
  points.frustumCulled = false
  const random = seeded(31)
  let next = 0
  let since = 0
  return {
    object: points,
    step: (dt, thrusting, tip) => {
      since += dt
      if (thrusting && since > EVERY) {
        since = 0
        next = (next + 1) % COUNT
        positions[next * 3] = tip.x + (random() - 0.5) * 0.15
        positions[next * 3 + 1] = tip.y + 0.02
        positions[next * 3 + 2] = tip.z + (random() - 0.5) * 0.15
        age[next] = 0
      }
      for (let i = 0; i < COUNT; i++) {
        age[i] = age[i]! + dt
        sizes[i] = Math.max(0, SIZE * (1 - age[i]! / LIFE))
      }
      geometry.getAttribute('position').needsUpdate = true
      geometry.getAttribute('size').needsUpdate = true
    },
    clear: () => {
      age.fill(LIFE * 10)
    },
    setScale: (dpr, pixelsPerUnit) => {
      material.uniforms.dpr!.value = dpr
      material.uniforms.scale!.value = pixelsPerUnit
    },
  }
}
