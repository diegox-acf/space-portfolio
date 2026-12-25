// The black hole (/dev/null): a placeholder until feature 06, far beyond the system in the real
// direction of the galactic centre: the void, a banded disk and a sun ring, facing the sun.
import { Color, DoubleSide, Group, Mesh, RingGeometry, ShaderMaterial, SphereGeometry } from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import { flat, shared, track } from '../materials/toon.ts'
import type { Body } from './body.ts'
import { LAYOUT } from './layout.ts'

const vertexShader = /* glsl */ `
  varying vec2 vP;
  void main() {
    vP = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const fragmentShader = /* glsl */ `
  uniform vec3 c[4];
  uniform vec3 ink;
  varying vec2 vP;
  void main() {
    float r = length(vP);
    float f = (r - 2.0) / 4.3;
    int b = int(clamp(floor(f * 4.0), 0.0, 3.0));
    vec3 col = b == 0 ? c[0] : (b == 1 ? c[1] : (b == 2 ? c[2] : c[3]));
    float e = abs(fract(f * 4.0 + 0.5) - 0.5);
    if (e < 0.035 || r < 2.06 || r > 6.22) col = ink;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`

export function createBlackHole(): Body {
  const group = new Group()
  group.add(new Mesh(track(new SphereGeometry(1.5, 32, 20)), flat(palette.void)))
  const material = shared(
    'system:disk',
    () =>
      new ShaderMaterial({
        uniforms: {
          c: {
            value: [palette.sun, palette.orange, palette.red, palette.orangeInk].map(
              (h) => new Color(h),
            ),
          },
          ink: { value: new Color(palette.ink) },
        },
        vertexShader,
        fragmentShader,
        side: DoubleSide,
      }),
  )
  const disk = new Mesh(track(new RingGeometry(2.0, 6.3, 96, 1)), material)
  disk.rotation.x = -0.4
  const ring = new Mesh(track(new RingGeometry(1.55, 1.68, 64)), flat(palette.sun, DoubleSide))
  group.add(disk, ring)
  group.scale.setScalar(LAYOUT.blackHole.scale)
  return {
    object: group,
    tick: ({ places, swell }) => {
      group.scale.setScalar(LAYOUT.blackHole.scale * (swell.get('/dev/null') ?? 1))
      // It never moves: placed and turned toward the sun once.
      if (group.position.lengthSq() > 0) return
      const at = places.scenery.find((s) => s.id === 'black-hole')
      if (!at) return
      group.position.set(at.x, at.y, at.z)
      group.lookAt(0, 0, 0)
    },
  }
}
