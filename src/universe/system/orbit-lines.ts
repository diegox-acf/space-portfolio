// Faint orbit lines: every planet's real ellipse through the distance rule, in one line set, so
// Pluto's dips inside Neptune's. One more line can be lit on its own (pointing at a place, US4).
import {
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
} from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import { ELEMENTS, type PlanetId } from '../../sky/ephemeris.ts'
import { aroundEarth, cometOrbit, satelliteAngles } from '../logic/places.ts'
import { distanceFromSun, onPlane } from '../logic/scale.ts'
import type { Destination } from '../logic/world.ts'
import { shared, track } from '../materials/toon.ts'
import type { Body } from './body.ts'
import { LAYOUT } from './layout.ts'

const SEGMENTS = 192
const RAD = Math.PI / 180
const TAU = Math.PI * 2

/** A point of a planet's orbit, `i` steps of `SEGMENTS` around. */
function orbitPoint(id: PlanetId, i: number, out: { x: number; z: number }) {
  const [, , perihelion, e, a] = ELEMENTS[id]
  const nu = (i / SEGMENTS) * Math.PI * 2
  const distance = (a * (1 - e * e)) / (1 + e * Math.cos(nu))
  onPlane(perihelion * RAD + nu, distanceFromSun(distance), out)
}

/** What a place's orbit depends on: what it is, and the body it is on or around. */
export type Orbiting = Pick<Destination, 'kind' | 'host'>

type Point = { x: number; y: number; z: number }
type Path = (turn: number, out: Point) => void

/** The closed paths a place moves along; around Earth, they are relative to it. */
function pathsOf({ kind, host }: Orbiting): { paths: Path[]; aroundEarth: boolean } {
  const { moon, station, satellites, belt } = LAYOUT
  const circle =
    (radius: number): Path =>
    (turn, out) => {
      out.x = Math.cos(turn * TAU) * radius
      out.y = 0
      out.z = Math.sin(turn * TAU) * radius
    }
  if (kind === 'station')
    return {
      paths: [(turn, out) => aroundEarth(station, station.node * RAD, turn * TAU, out)],
      aroundEarth: true,
    }
  if (kind === 'satellites')
    return {
      paths: Array.from({ length: satellites.planes }, (_, i): Path => {
        const on = { node: 0, angle: 0 }
        satelliteAngles(i, 0, on)
        return (turn, out) => aroundEarth(satellites, on.node, turn * TAU, out)
      }),
      aroundEarth: true,
    }
  if (host === 'moon') return { paths: [circle(moon.orbit)], aroundEarth: true }
  if (kind === 'asteroid') return { paths: [circle(belt.orbit)], aroundEarth: false }
  if (kind === 'comet')
    return {
      paths: [
        (turn, out) => {
          cometOrbit(turn * TAU, out)
          out.y = 0
        },
      ],
      aroundEarth: false,
    }
  if (host)
    return {
      paths: [
        (turn, out) => {
          orbitPoint(host as PlanetId, turn * SEGMENTS, out)
          out.y = 0
        },
      ],
      aroundEarth: false,
    }
  // The sun, the probes and the black hole circle nothing here.
  return { paths: [], aroundEarth: false }
}

export interface OrbitLines extends Body {
  /** Lights one place's orbit, or none. */
  light: (place: Orbiting | null) => void
}

export function createOrbitLines(): OrbitLines {
  const points: number[] = []
  const at = { x: 0, y: 0, z: 0 }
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

  const path = new BufferAttribute(new Float32Array(SEGMENTS * LAYOUT.satellites.planes * 2 * 3), 3)
  const litGeometry = track(new BufferGeometry())
  litGeometry.setAttribute('position', path)
  const lit = new LineSegments(
    litGeometry,
    shared('system:orbit-lit', () => new LineBasicMaterial({ color: palette.sun })),
  )
  lit.name = 'orbit-lit'
  lit.visible = false
  lit.frustumCulled = false
  let withEarth = false
  const object = new Group()
  object.add(faint, lit)
  return {
    object,
    light: (place) => {
      const { paths, aroundEarth: near } = place
        ? pathsOf(place)
        : { paths: [], aroundEarth: false }
      lit.visible = paths.length > 0
      if (!lit.visible) return
      withEarth = near
      let n = 0
      for (const point of paths)
        for (let i = 0; i < SEGMENTS; i++)
          for (const k of [i, i + 1]) {
            point(k / SEGMENTS, at)
            path.setXYZ(n++, at.x, at.y, at.z)
          }
      litGeometry.setDrawRange(0, n)
      path.needsUpdate = true
    },
    tick: ({ places }) => {
      if (!lit.visible) return
      if (withEarth) lit.position.copy(places.bodies.earth)
      else lit.position.set(0, 0, 0)
    },
  }
}
