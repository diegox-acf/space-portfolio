import { BODIES, PLANETS, type BodyId } from '../system/bodies.ts'
import { LAYOUT } from '../system/layout.ts'
import { HOLE } from './area.ts'
import {
  daysSinceJ2000,
  heliocentric,
  moonFromSun,
  onEllipse,
  type Heliocentric,
  type PlanetId,
} from '../../sky/ephemeris.ts'
import type { Placed } from './range.ts'
import { distanceFromSun, onPlane } from './scale.ts'
import { planet404, type Destination, type Scenery } from './world.ts'

// Where everything is on the two clocks (data-model.md › Clocks): the one place the scene, the
// labels, the range and the autopilot read. Near Earth, angles count from the sun's direction, so
// the Moon's phase and the time of day stay right while the planet clock runs far ahead.

export interface Spot {
  x: number
  y: number
  z: number
}

const RAD = Math.PI / 180
const TAU = Math.PI * 2
const YEAR = 365.25
/** Filled in place, so the frame loop allocates nothing. */
const polar: Heliocentric = { longitude: 0, distance: 0 }

/** The share of a turn done, kept small so the angle stays exact far from the year 2000. */
const turns = (time: number, period: number) => ((time / period) % 1) * TAU

/** A point on a tilted circle around Earth's equator, relative to Earth's centre. */
export function aroundEarth(
  orbit: { orbit: number; inclination: number },
  node: number,
  angle: number,
  out: Spot,
): Spot {
  // Counter-clockwise seen from the north, then inclined, turned to its node, and tilted with Earth.
  const x0 = Math.cos(angle) * orbit.orbit
  const z0 = -Math.sin(angle) * orbit.orbit
  const inc = orbit.inclination * RAD
  const y1 = -z0 * Math.sin(inc)
  const z1 = z0 * Math.cos(inc)
  const x2 = x0 * Math.cos(node) + z1 * Math.sin(node)
  const z2 = -x0 * Math.sin(node) + z1 * Math.cos(node)
  const tilt = -BODIES.earth.tilt * RAD
  out.x = x2
  out.y = y1 * Math.cos(tilt) - z2 * Math.sin(tilt)
  out.z = y1 * Math.sin(tilt) + z2 * Math.cos(tilt)
  return out
}

/** The station's angle on its orbit. */
export const stationAngle = (localDate: number) => turns(localDate, LAYOUT.station.minutes * 60e3)
/** Satellite `i`: its orbit's node and its angle there. Two on each orbit, opposite. */
export function satelliteAngles(
  i: number,
  localDate: number,
  out: { node: number; angle: number },
): void {
  const { planes, hours } = LAYOUT.satellites
  const plane = i % planes
  out.node = (plane * TAU) / planes
  out.angle = turns(localDate, hours * 36e5) + Math.floor(i / planes) * Math.PI + plane * 0.5
}

/** Where the named asteroid `i` sits in the main belt, in radians; more than four fit between. */
export function asteroidAngle(i: number): number {
  const { angles } = LAYOUT.belt
  return angles[i % angles.length]! + Math.floor(i / angles.length) * 0.7
}

/** How far a body has turned around its own axis, in radians. */
export const spinOf = (dayHours: number, localDate: number) => turns(localDate, dayHours * 36e5)

/** Earth's turn: the side facing the sun is the one with noon now (UTC). */
export function earthSpin(planetDate: number, localDate: number): number {
  const hours = ((((daysSinceJ2000(localDate) + 0.5) % 1) + 1) % 1) * 24
  return heliocentric('earth', planetDate, polar).longitude + Math.PI - (12 - hours) * 15 * RAD
}

/** Where Planet 404 stands (D-153, D-159). */
export function planet404Place(): Placed {
  const { longitude, distance } = LAYOUT.planet404
  const { id, radius, reach } = planet404()
  const place = { id, x: 0, y: 0, z: 0, radius, reach, landable: true, inside: 0 }
  return onPlane(longitude * RAD, distance, place)
}

const C = LAYOUT.comet
/** The comet on its made-up ellipse, `days` after the visit's date. */
export function cometAt(days: number, out: { x: number; z: number }): void {
  const period = YEAR * Math.pow(C.au, 1.5)
  const mean = ((days - C.perihelionIn * YEAR) / period) * TAU
  const { longitude, distance } = onEllipse(mean, C.eccentricity, C.au, C.perihelion * RAD, polar)
  onPlane(longitude, distanceFromSun(Math.max(C.nearest, distance)), out)
}

/** A point of the comet's path, by eccentric anomaly (radians), so the points spread evenly. */
export function cometOrbit(anomaly: number, out: { x: number; z: number }): void {
  const period = YEAR * Math.pow(C.au, 1.5)
  const mean = anomaly - C.eccentricity * Math.sin(anomaly)
  cometAt((mean / TAU) * period + C.perihelionIn * YEAR, out)
}

export interface Places {
  bodies: Record<BodyId, Spot>
  /** Radians each belt has turned, for `rotation.y`. */
  belt: number
  kuiper: number
  /** In the destination list's order. */
  placed: Placed[]
  /** Bodies with a note only. */
  scenery: Placed[]
  /** Planet 404, which is in no list and never moves (D-155). */
  planet: Placed
  update: (planetDate: number, localDate: number) => void
}

export function createPlaces(
  destinations: readonly Destination[],
  scenery: readonly Scenery[],
  /** The visit's date (ms). */
  start: number,
): Places {
  const bodies = Object.fromEntries(
    Object.keys(BODIES).map((id) => [id, { x: 0, y: 0, z: 0 }]),
  ) as Record<BodyId, Spot>
  const earth = destinations.find((d) => d.kind === 'earth')
  const placed = destinations.map((d): Placed => ({
    id: d.id,
    x: 0,
    y: 0,
    z: 0,
    radius: d.radius,
    reach: d.reach,
    landable: true,
    inside: d.kind === 'satellites' && earth ? earth.radius + earth.reach : 0,
  }))
  // Which asteroid or probe each one is.
  const nth = new Map<string, number>()
  const seen = new Map<string, number>()
  for (const d of destinations) {
    nth.set(d.id, d.slot ?? seen.get(d.kind) ?? 0)
    seen.set(d.kind, (seen.get(d.kind) ?? 0) + 1)
  }
  const notes = scenery.map((s): Placed => ({
    id: s.id,
    x: 0,
    y: 0,
    z: 0,
    radius: BODIES[s.id].size,
    reach: 0,
    landable: false,
    inside: 0,
  }))
  const copy = (from: Spot, to: Spot) => {
    to.x = from.x
    to.y = from.y
    to.z = from.z
  }
  const near: Spot = { x: 0, y: 0, z: 0 }

  const places: Places = {
    bodies,
    belt: 0,
    kuiper: 0,
    placed,
    scenery: notes,
    planet: planet404Place(),
    update: (planetDate, localDate) => {
      for (const { id } of PLANETS) {
        const { longitude, distance } = heliocentric(id as PlanetId, planetDate, polar)
        onPlane(longitude, distanceFromSun(distance), bodies[id])
      }
      const fromEarth = heliocentric('earth', planetDate, polar).longitude + Math.PI
      onPlane(fromEarth + moonFromSun(localDate), LAYOUT.moon.orbit, bodies.moon)
      bodies.moon.x += bodies.earth.x
      bodies.moon.z += bodies.earth.z
      const days = daysSinceJ2000(planetDate)
      places.belt = turns(days, YEAR * Math.pow(LAYOUT.belt.au, 1.5))
      places.kuiper = turns(days, YEAR * Math.pow(LAYOUT.kuiper.au, 1.5))

      for (let i = 0; i < destinations.length; i++) {
        const d = destinations[i]!
        const at = placed[i]!
        const k = nth.get(d.id)!
        switch (d.kind) {
          case 'sun':
            break
          case 'earth':
          case 'satellites':
          case 'mission':
            copy(bodies[d.host!], at)
            break
          case 'station': {
            const { node } = LAYOUT.station
            aroundEarth(LAYOUT.station, node * RAD, stationAngle(localDate), near)
            at.x = bodies.earth.x + near.x
            at.y = bodies.earth.y + near.y
            at.z = bodies.earth.z + near.z
            break
          }
          case 'asteroid': {
            const { orbit } = LAYOUT.belt
            const a = asteroidAngle(k)
            at.x = Math.cos(a - places.belt) * orbit
            at.z = Math.sin(a - places.belt) * orbit
            break
          }
          case 'probe': {
            const { angles, distances } = LAYOUT.probes
            const a = angles[k % angles.length]! + Math.floor(k / angles.length) * 0.6
            const r = distances[k % distances.length]!
            at.x = Math.cos(a) * r
            at.z = Math.sin(a) * r
            break
          }
          case 'comet':
            cometAt((planetDate - start) / 864e5, at)
            break
          case 'black-hole':
            copy(HOLE, at)
            break
        }
      }
      for (let i = 0; i < scenery.length; i++) {
        copy(bodies[scenery[i]!.id], notes[i]!)
      }
    },
  }
  places.update(start, start)
  return places
}
