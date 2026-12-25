// The Moon (D-084): one face always toward Earth, today's phase, its seas and bright craters, and a
// faint line for its orbit.
import { BufferGeometry, Float32BufferAttribute, Group, Line, LineBasicMaterial } from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import type { Places } from '../logic/places.ts'
import { shared, track } from '../materials/toon.ts'
import { BODIES } from './bodies.ts'
import type { Body } from './body.ts'
import { paintedBall } from './build.ts'
import { LAYOUT } from './layout.ts'

/** The turn that points the near side (+Z) at Earth. */
export const moonTurn = ({ bodies: { earth, moon } }: Places) =>
  Math.atan2(earth.x - moon.x, earth.z - moon.z)

export function createMoon(): Body {
  const { size, cells, paint } = BODIES.moon
  const group = new Group()
  const moon = new Group()
  moon.name = 'body:moon'
  moon.add(paintedBall('moon', 'big', size, cells, paint, 0.035))

  const points: number[] = []
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2
    points.push(Math.cos(a) * LAYOUT.moon.orbit, 0, Math.sin(a) * LAYOUT.moon.orbit)
  }
  const geometry = track(new BufferGeometry())
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  const orbit = new Line(
    geometry,
    shared(
      'system:orbits',
      () => new LineBasicMaterial({ color: palette.cream, transparent: true, opacity: 0.16 }),
    ),
  )
  group.add(moon, orbit)
  return {
    object: group,
    tick: ({ places, hidden, swell }) => {
      const at = places.bodies.moon
      const { earth } = places.bodies
      moon.visible = !hidden.has('moon')
      moon.position.set(at.x, at.y, at.z)
      moon.scale.setScalar(swell.get('moon') ?? 1)
      moon.rotation.y = moonTurn(places)
      orbit.position.set(earth.x, earth.y, earth.z)
    },
  }
}
