// The comet (Now, FR-008): a simple placeholder until feature 07. A small icy body in a green coma,
// with two cut-paper tails that always point away from the sun: a straight teal one and a wider,
// bent sun-coloured one of dust. Its made-up path is in layout.ts (data-model.md › Comet).
import {
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from 'three'
import { palette, type PaletteColour } from '../../../tokens/generated/tokens.ts'
import { cometAt } from '../logic/places.ts'
import type { Placed } from '../logic/range.ts'
import { shared, track } from '../materials/toon.ts'
import type { Body } from './body.ts'
import { part } from './build.ts'

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
// Three flat steps of strength along the tail, no gradient.
const fragmentShader = /* glsl */ `
  uniform vec3 color;
  uniform float bend;
  uniform vec2 width;
  uniform vec2 steps;
  varying vec2 vUv;
  void main() {
    float x = vUv.x;
    float y = vUv.y * 2.0 - 1.0 - bend * x * x;
    float w = mix(width.x, width.y, pow(x, 0.55));
    if (x > 0.9) w *= sqrt(max(0.0, 1.0 - pow((x - 0.9) / 0.1, 2.0)));
    if (abs(y) > w) discard;
    float a = x < steps.x ? 0.9 : (x < steps.y ? 0.55 : 0.28);
    gl_FragColor = vec4(color, a);
    #include <colorspace_fragment>
  }
`

interface TailLook {
  colour: PaletteColour
  width: readonly [number, number]
  steps: readonly [number, number]
  /** Its length and breadth against the straight tail's. */
  long: number
  broad: number
}

const ION: TailLook = { colour: 'teal', width: [0.08, 0.26], steps: [0.35, 0.7], long: 1, broad: 1 }
const DUST: TailLook = {
  colour: 'sun',
  width: [0.12, 0.5],
  steps: [0.25, 0.55],
  long: 0.8,
  broad: 2.2,
}
const BEND = 0.55

const glow = (key: string, colour: PaletteColour, opacity: number) =>
  shared(
    key,
    () =>
      new MeshBasicMaterial({
        color: palette[colour],
        transparent: true,
        opacity,
        depthWrite: false,
      }),
  )

export function createComet(
  /** The visit's date (ms). */
  start: number,
): Body {
  const object = new Group()
  const head = new Group()
  const coma = new Group()
  coma.add(new Mesh(track(new CircleGeometry(0.6, 28)), glow('comet:coma', 'teal', 0.32)))
  const inner = new Mesh(track(new CircleGeometry(0.36, 28)), glow('comet:inner', 'paper', 0.8))
  inner.position.z = 0.01
  coma.add(inner)
  head.add(part(new IcosahedronGeometry(0.22, 1), 'cream', 0.03), coma)
  object.add(head)

  // One unit long from the head outward, along +X.
  const plane = track(new PlaneGeometry(1, 1).translate(0.5, 0, 0))
  const tails = [ION, DUST].map((look) => {
    const material = shared(
      `comet:${look.colour}`,
      () =>
        new ShaderMaterial({
          uniforms: {
            color: { value: new Color(palette[look.colour]) },
            bend: { value: 0 },
            width: { value: look.width },
            steps: { value: look.steps },
          },
          vertexShader,
          fragmentShader,
          transparent: true,
          depthWrite: false,
          side: DoubleSide,
        }),
    )
    const mesh = new Mesh(plane, material)
    object.add(mesh)
    return { look, mesh, material }
  })
  tails[0]!.mesh.name = 'comet-tail'

  const away = new Vector3()
  const facing = new Vector3()
  const across = new Vector3()
  const basis = new Matrix4()
  const next = { x: 0, z: 0 }
  /** Its place, updated in place each frame: looked up once. */
  let at: Placed | undefined
  return {
    object,
    tick: ({ places, camera, planetDate, swell }) => {
      at ??= places.placed.find((d) => d.id === '/now')
      if (!at) return
      head.position.set(at.x, at.y, at.z)
      head.scale.setScalar(swell.get('/now') ?? 1)
      coma.quaternion.copy(camera.quaternion)
      away.copy(head.position).normalize()
      facing.subVectors(camera.position, head.position)
      facing.addScaledVector(away, -facing.dot(away)).normalize()
      across.crossVectors(facing, away)
      basis.makeBasis(away, across, facing)
      // Longer near the sun.
      const long = Math.min(12, Math.max(4, 300 / head.position.length()))
      // Dust lags behind the motion.
      cometAt((planetDate - start) / 864e5 + 5, next)
      const lag = Math.sign((next.x - at.x) * across.x + (next.z - at.z) * across.z)
      for (const { look, mesh, material } of tails) {
        mesh.position.copy(head.position)
        mesh.quaternion.setFromRotationMatrix(basis)
        mesh.scale.set(long * look.long, look.broad, 1)
        if (look === DUST) material.uniforms.bend!.value = -lag * BEND
      }
    },
  }
}
