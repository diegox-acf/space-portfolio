// The planets but Earth, and Pluto (research R1): painted balls on their real tilts, with Saturn's
// and Uranus's rings, and every other planet's moons as copies of one ball.
import {
  Color,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  Quaternion,
  RingGeometry,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { palette } from '../../../tokens/generated/tokens.ts'
import { createAsides, inTheWay } from '../logic/aside.ts'
import { spinOf } from '../logic/places.ts'
import { bodySize } from '../logic/scale.ts'
import { track } from '../materials/toon.ts'
import { PLANETS, type BodyData } from './bodies.ts'
import type { Body } from './body.ts'
import { instanced, paintedBall, solid, toonColours } from './build.ts'

const RAD = Math.PI / 180
/** The tiniest moons are still drawn this big, or they'd vanish. */
const MOON_LEAST = 0.07

const detailOf = (body: BodyData) =>
  body.radius > 9 ? 'big' : body.radius < 0.4 ? 'small' : 'middle'

function ringsOf(body: BodyData): Mesh {
  const parts = body.rings.map(([inner, outer, colour]) =>
    solid(new RingGeometry(body.size * inner, body.size * outer, 96), colour),
  )
  const rings = new Mesh(track(mergeGeometries(parts)), toonColours(false, DoubleSide))
  for (const part of parts) part.dispose()
  rings.rotation.x = -Math.PI / 2
  return rings
}

export function createPlanets(): Body {
  const object = new Group()
  const planets = PLANETS.filter((body) => body.id !== 'earth').map((body) => {
    const group = new Group()
    group.name = `body:${body.id}`
    const tilt = new Group()
    tilt.rotation.x = -body.tilt * RAD
    const ball = paintedBall(body.id, detailOf(body), body.size, body.cells, body.paint)
    tilt.add(ball)
    if (body.rings.length > 0) tilt.add(ringsOf(body))
    group.add(tilt)
    object.add(group)
    return { body, group, ball }
  })

  const moons = PLANETS.flatMap((body) => body.moons.map((moon, k) => ({ moon, host: body.id, k })))
  const { mesh, hull } = instanced(
    track(new IcosahedronGeometry(1, 2)),
    toonColours(true),
    moons.length,
    0.03,
    true,
  )
  const colour = new Color()
  moons.forEach(({ moon }, i) => mesh.setColorAt(i, colour.set(palette[moon.colour])))
  object.add(mesh, hull)

  const m = new Matrix4()
  const p = new Vector3()
  const q = new Quaternion()
  const s = new Vector3()
  const aside = createAsides(moons.length)
  return {
    object,
    tick: ({ dt, reduced, places, localDate, hidden, clear, swell }) => {
      for (const { body, group, ball } of planets) {
        const at = places.bodies[body.id]
        group.visible = !hidden.has(body.id)
        group.position.set(at.x, at.y, at.z)
        group.scale.setScalar(swell.get(body.id) ?? 1)
        ball.rotation.y = spinOf(body.dayHours, localDate)
      }
      for (let i = 0; i < moons.length; i++) {
        const { moon, host, k } = moons[i]!
        const at = places.bodies[host]
        const a = 1 + k * 2.1 + spinOf(moon.days * 24, localDate)
        p.set(at.x + Math.cos(a) * moon.orbit, at.y, at.z - Math.sin(a) * moon.orbit)
        const radius = Math.max(MOON_LEAST, bodySize(moon.radius))
        const size = aside(i, inTheWay(clear, p.x, p.y, p.z, radius), dt, reduced)
        m.compose(p, q, s.setScalar(hidden.has(host) ? 0 : radius * size))
        mesh.setMatrixAt(i, m)
      }
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
