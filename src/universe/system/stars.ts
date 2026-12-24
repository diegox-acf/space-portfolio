// The System's far stars: one static point set on a wide shell (the flight study), seeded so every
// visit is the same.
import { BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial, Vector3 } from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import { shared, track } from '../materials/toon.ts'
import { seeded } from '../logic/random.ts'
import type { Body } from './body.ts'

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
    if (length(gl_PointCoord - 0.5) > 0.5) discard;
    gl_FragColor = vec4(color, 0.8);
    #include <colorspace_fragment>
  }
`

export interface StarsBody extends Body {
  setPixelRatio: (dpr: number) => void
}

export function createStars(count = 1400): StarsBody {
  const random = seeded(1977)
  const positions = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const v = new Vector3()
  for (let i = 0; i < count; i++) {
    // A random direction, flattened a little toward the plane, on a shell 320–440 out.
    const z = random() * 2 - 1
    const a = random() * Math.PI * 2
    const s = Math.sqrt(1 - z * z)
    v.set(Math.cos(a) * s, z * 0.9 - 0.15, Math.sin(a) * s)
    v.normalize().multiplyScalar(320 + random() * 120)
    positions.set([v.x, v.y, v.z], i * 3)
    sizes[i] = random() < 0.1 ? 3.2 : 1.4 + random() * 1.2
  }
  const geometry = track(new BufferGeometry())
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('size', new BufferAttribute(sizes, 1))
  const material = shared(
    'system:stars',
    () =>
      new ShaderMaterial({
        uniforms: { color: { value: new Color(palette.cream) }, dpr: { value: 1 } },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
      }),
  )
  const points = new Points(geometry, material)
  points.frustumCulled = false
  return {
    object: points,
    setPixelRatio: (dpr) => {
      material.uniforms.dpr!.value = dpr
    },
  }
}
