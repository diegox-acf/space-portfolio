// The comet (Now, D-125, D-126): the hero's asteroid, its rough rock and its trail of three bands,
// on a made-up path (layout.ts). The trail is one mesh of nested cones, ink edge first, so it has the
// hero's look from every side and never swings when the camera passes behind it.
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  FrontSide,
  Group,
  Mesh,
  ShaderMaterial,
} from 'three'
import { motion, palette } from '../../../tokens/generated/tokens.ts'
import { TIP_EDGE, trailLength, trailTurn } from '../logic/comet.ts'
import type { Placed } from '../logic/range.ts'
import { ROCK_OUTLINE, rockGeometry, TRAIL_BANDS, TRAIL_EDGE } from '../materials/asteroid.ts'
import { shared, toon, track } from '../materials/toon.ts'
import type { Body } from './body.ts'
import { withHull } from './build.ts'
import { LAYOUT } from './layout.ts'

const { rock: ROCK } = LAYOUT.comet
const { tumble, stretch, bulge } = motion.comet
const TAU = Math.PI * 2
const glsl = (n: number) => n.toFixed(5)

/** Rings along each cone, and points around it. */
const RINGS = 20
const AROUND = 10
/** The cones start a little behind the rock's middle, and count as this much farther away than they
 * are: the rock always covers their open end, as the hero cuts it out. */
const START = ROCK * 0.3
const BEHIND = 0.85
/** The bulge's length along the trail, and the bands' steps apart (the study page). */
const BULGE_WAVE = 1.25
const BAND_STEP = 2.1

// `layer` 0 is the ink edge around band 0; 1 to 3 are the bands. `position.x` runs 0…1 along the
// cone, `position.yz` is the point around it.
const vertexShader = /* glsl */ `
  attribute float layer;
  uniform float length;
  uniform float stretch;
  uniform float bulge;
  uniform float moving;
  varying float vLayer;
  void main() {
    vLayer = layer;
    float band = max(0.0, layer - 1.0);
    float half_ = ${TRAIL_BANDS.map(({ half }, i) => (i < 2 ? `band < ${i}.5 ? ${glsl(half * ROCK)} : ` : glsl(half * ROCK))).join('')};
    float share = ${TRAIL_BANDS.map((band, i) => (i < 2 ? `band < ${i}.5 ? ${glsl(band.length)} : ` : glsl(band.length))).join('')};
    float tip = share * length * (1.0 + moving * ${glsl(stretch.amount)} * sin(stretch + band * ${glsl(BAND_STEP)}));
    float edge = layer < 0.5 ? ${glsl(TRAIL_EDGE * ROCK)} : 0.0;
    float x = mix(${glsl(START)}, tip + (layer < 0.5 ? ${glsl(TIP_EDGE)} : 0.0), position.x);
    float wave = pow(max(0.0, sin(x * ${glsl(BULGE_WAVE)} - bulge)), 3.0);
    float across = half_ * max(0.0, 1.0 - x / tip) * (1.0 + moving * ${glsl(bulge.amount)} * wave);
    across += edge * (1.0 - smoothstep(tip, tip + ${glsl(TIP_EDGE)}, x));
    vec4 seen = modelViewMatrix * vec4(x, position.yz * across, 1.0);
    gl_Position = projectionMatrix * seen;
    vec4 back = projectionMatrix * vec4(seen.xyz * (1.0 + ${glsl(BEHIND)} / max(0.001, -seen.z)), 1.0);
    if (seen.z < -0.1) gl_Position.z = back.z / back.w * gl_Position.w;
  }
`
const fragmentShader = /* glsl */ `
  uniform vec3 colors[4];
  varying float vLayer;
  void main() {
    vec3 color = vLayer < 0.5 ? colors[0] : vLayer < 1.5 ? colors[1] : vLayer < 2.5 ? colors[2] : colors[3];
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

function trailGeometry(): BufferGeometry {
  const layers = TRAIL_BANDS.length + 1
  const position: number[] = []
  const layer: number[] = []
  const index: number[] = []
  for (let l = 0; l < layers; l++) {
    const first = position.length / 3
    for (let i = 0; i <= RINGS; i++)
      for (let k = 0; k < AROUND; k++) {
        const a = (k / AROUND) * TAU
        position.push(i / RINGS, Math.cos(a), Math.sin(a))
        layer.push(l)
      }
    for (let i = 0; i < RINGS; i++)
      for (let k = 0; k < AROUND; k++) {
        const a = first + i * AROUND + k
        const b = first + i * AROUND + ((k + 1) % AROUND)
        index.push(a, b, a + AROUND, b, b + AROUND, a + AROUND)
      }
  }
  const geometry = track(new BufferGeometry())
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('layer', new Float32BufferAttribute(layer, 1))
  geometry.setIndex(index)
  return geometry
}

const trailMaterial = () =>
  shared(
    'comet:trail',
    () =>
      new ShaderMaterial({
        uniforms: {
          colors: {
            value: [palette.ink, ...TRAIL_BANDS.map((band) => band.color)].map((c) => new Color(c)),
          },
          length: { value: 1 },
          stretch: { value: 0 },
          bulge: { value: 0 },
          moving: { value: 1 },
        },
        vertexShader,
        fragmentShader,
        // Solid, but drawn after the solid things and in order: ink, orange, sun, cream.
        transparent: true,
        depthWrite: false,
        side: FrontSide,
      }),
  )

export function createComet(): Body {
  const object = new Group()
  const rock = withHull(
    new Mesh(rockGeometry().scale(ROCK, ROCK, ROCK), toon(palette.cream)),
    ROCK_OUTLINE * ROCK,
  )
  rock.name = 'comet-rock'
  const material = trailMaterial()
  const trail = new Mesh(trailGeometry(), material)
  trail.name = 'comet-tail'
  // The shader gives it its size.
  trail.frustumCulled = false
  object.add(rock, trail)

  const { length, stretch: stretching, bulge: bulging, moving } = material.uniforms
  /** Ms it has moved for: it stands still while paused or under reduced motion. */
  let moved = 0
  /** Its place, updated in place each frame: looked up once. */
  let at: Placed | undefined
  return {
    object,
    tick: ({ places, dt, reduced, swell }) => {
      at ??= places.placed.find((d) => d.id === '/now')
      if (!at) return
      if (!reduced) moved += dt * 1000
      object.position.set(at.x, at.y, at.z)
      object.scale.setScalar(swell.get('/now') ?? 1)
      const turn = (moved / tumble) * TAU
      rock.rotation.set(0.4 + turn * 0.55, turn, 0)
      trail.rotation.y = trailTurn(at.x, at.z)
      length!.value = trailLength(at.x, at.z)
      stretching!.value = (moved / stretch.every) * TAU
      bulging!.value = (moved / bulge.every) * TAU
      moving!.value = reduced ? 0 : 1
    },
  }
}
