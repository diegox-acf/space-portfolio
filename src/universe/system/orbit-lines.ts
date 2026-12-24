// Faint orbit lines: every planet's real ellipse through the distance rule, in one line set, so
// Pluto's dips inside Neptune's. One more line can be lit on its own (pointing at a place, US4).
import {
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  LineSegments,
} from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import { ELEMENTS, type PlanetId } from '../logic/ephemeris.ts'
import { distanceFromSun, onPlane } from '../logic/scale.ts'
import { shared, track } from '../materials/toon.ts'
import type { Body } from './body.ts'

const SEGMENTS = 192
const RAD = Math.PI / 180

/** A point of a planet's orbit, `i` steps of `SEGMENTS` around. */
function orbitPoint(id: PlanetId, i: number, out: { x: number; z: number }) {
  const [, , perihelion, e, a] = ELEMENTS[id]
  const nu = (i / SEGMENTS) * Math.PI * 2
  const distance = (a * (1 - e * e)) / (1 + e * Math.cos(nu))
  onPlane(perihelion * RAD + nu, distanceFromSun(distance), out)
}

export interface OrbitLines extends Body {
  /** Lights one planet's orbit, or none. */
  light: (id: PlanetId | null) => void
}

export function createOrbitLines(): OrbitLines {
  const points: number[] = []
  const at = { x: 0, z: 0 }
  for (const id of Object.keys(ELEMENTS) as PlanetId[])
    for (let i = 0; i < SEGMENTS; i++)
      for (const k of [i, i + 1]) {
        orbitPoint(id, k, at)
        points.push(at.x, 0, at.z)
      }
  const geometry = track(new BufferGeometry())
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  const faint = new LineSegments(
    geometry,
    shared(
      'system:orbits',
      () => new LineBasicMaterial({ color: palette.cream, transparent: true, opacity: 0.16 }),
    ),
  )

  const path = new BufferAttribute(new Float32Array((SEGMENTS + 1) * 3), 3)
  const litGeometry = track(new BufferGeometry())
  litGeometry.setAttribute('position', path)
  const lit = new Line(
    litGeometry,
    shared('system:orbit-lit', () => new LineBasicMaterial({ color: palette.sun })),
  )
  lit.visible = false
  lit.frustumCulled = false
  const object = new Group()
  object.add(faint, lit)
  return {
    object,
    light: (id) => {
      lit.visible = id !== null
      if (!id) return
      for (let i = 0; i <= SEGMENTS; i++) {
        orbitPoint(id, i, at)
        path.setXYZ(i, at.x, 0, at.z)
      }
      path.needsUpdate = true
    },
  }
}
