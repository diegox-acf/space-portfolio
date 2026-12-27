// Earth, home (FR-005): the real continents from the land map, ice and deserts, the 23.4° tilt, the
// side facing the sun that has daylight now, city lights on the night side only, and cut-paper clouds
// drifting on the local clock.
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Points,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import type { RunningTier } from '../../state/universe-types.ts'
import { landAt } from '../logic/land.ts'
import { earthSpin, spinOf } from '../logic/places.ts'
import { seeded } from '../logic/random.ts'
import { shared, toon, track } from '../materials/toon.ts'
import { BODIES, desertAt, iceAt } from './bodies.ts'
import type { Body } from './body.ts'
import { instanced, paintedBall } from './build.ts'
import { directionAt } from './paint.ts'

const RAD = Math.PI / 180
const CITIES = 860
/** Cut-paper puffs by tier, three or four to a cloud. */
const PUFFS: Record<RunningTier, number> = { high: 110, medium: 80, low: 50 }
/** The clouds drift once around in this many days. */
const DRIFT_DAYS = 25

const cityVertex = /* glsl */ `
  uniform vec3 sunDirection;
  uniform float dpr;
  varying float vLit;
  void main() {
    vLit = dot(normalize(mat3(modelMatrix) * position), sunDirection);
    gl_PointSize = 2.2 * dpr;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const cityFragment = /* glsl */ `
  uniform vec3 color;
  varying float vLit;
  void main() {
    if (vLit > -0.06 || length(gl_PointCoord - 0.5) > 0.5) discard;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

/** Places people live: land away from deserts and ice, thinner toward the poles. */
function cityPoints(size: number): BufferGeometry {
  const random = seeded(11)
  const points: number[] = []
  const v = new Vector3()
  for (let i = 0; points.length < CITIES * 3 && i < 60_000; i++) {
    const la = Math.asin(random() * 2 - 1) / RAD
    const lo = random() * 360 - 180
    if (Math.abs(la) > 62 || !landAt(la, lo) || desertAt(la, lo) || iceAt(la, lo)) continue
    if (Math.abs(la) > 50 && random() < 0.6) continue
    directionAt(la, lo, v).multiplyScalar(size * 1.004)
    points.push(v.x, v.y, v.z)
  }
  const geometry = track(new BufferGeometry())
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  return geometry
}

function cloudPuffs(size: number) {
  const { mesh, hull } = instanced(
    track(new SphereGeometry(1, 8, 5)),
    toon(palette.paper),
    PUFFS.high,
    0.012,
  )
  const random = seeded(5)
  const m = new Matrix4()
  const q = new Quaternion()
  const s = new Vector3()
  const p = new Vector3()
  const forward = new Vector3(0, 0, 1)
  let i = 0
  while (i < PUFFS.high) {
    const la = (random() * 2 - 1) * 64
    const lo = random() * 360
    const count = 3 + Math.floor(random() * 2)
    for (let j = 0; j < count && i < PUFFS.high; j++, i++) {
      const r = 0.032 + random() * 0.026
      directionAt(la + (random() - 0.5) * 3.4, lo + (j - 1.5) * 3.2, p)
      q.setFromUnitVectors(forward, p)
      m.compose(p.multiplyScalar(size * 1.016), q, s.set(r * 1.7, r, r * 0.3))
      mesh.setMatrixAt(i, m)
    }
  }
  return { mesh, hull }
}

export interface EarthBody extends Body {
  setPixelRatio: (dpr: number) => void
  setTier: (tier: RunningTier) => void
}

export function createEarth(tier: RunningTier): EarthBody {
  const { size, cells, paint, tilt } = BODIES.earth
  const object = new Group()
  object.name = 'body:earth'
  const leaning = new Group()
  // The north pole leans toward ecliptic longitude 90°.
  leaning.rotation.x = -tilt * RAD
  const turning = new Group()
  turning.name = 'earth-globe'
  leaning.add(turning)
  object.add(leaning)

  const cities = shared(
    'earth:cities',
    () =>
      new ShaderMaterial({
        uniforms: {
          sunDirection: { value: new Vector3(1, 0, 0) },
          dpr: { value: 1 },
          color: { value: new Color(palette.sun) },
        },
        vertexShader: cityVertex,
        fragmentShader: cityFragment,
      }),
  )
  const puffs = cloudPuffs(size)
  const clouds = new Group()
  clouds.add(puffs.mesh, puffs.hull)
  turning.add(
    paintedBall('earth', 'big', size, cells, paint),
    new Points(cityPoints(size), cities),
    clouds,
  )
  const setTier = (next: RunningTier) => {
    puffs.mesh.count = puffs.hull.count = PUFFS[next]
  }
  setTier(tier)

  return {
    object,
    setTier,
    setPixelRatio: (dpr) => {
      cities.uniforms.dpr!.value = dpr
    },
    tick: ({ places, planetDate, localDate, hidden, swell }) => {
      const at = places.bodies.earth
      // Only ever for the comet (D-127).
      object.visible = !hidden.has('earth')
      object.position.set(at.x, at.y, at.z)
      object.scale.setScalar(swell.get('earth') ?? 1)
      turning.rotation.y = earthSpin(planetDate, localDate)
      clouds.rotation.y = spinOf(DRIFT_DAYS * 24, localDate)
      ;(cities.uniforms.sunDirection!.value as Vector3).set(-at.x, -at.y, -at.z).normalize()
    },
  }
}
