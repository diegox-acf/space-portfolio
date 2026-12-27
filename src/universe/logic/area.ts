import type { Area, Offer } from '../../state/journey-store.ts'
import { LAYOUT } from '../system/layout.ts'
import { wrap, type Edges } from './flight.ts'
import type { Placed } from './range.ts'
import { onPlane } from './scale.ts'
import { startSpot, type StartSpot } from './start.ts'

// The ship's two areas (feature 006, D-119; data-model.md › Area geometry). Each has its own origin:
// the sun, or the black hole. Beside the hole everything else in the sky is moved by minus its place.

const RAD = Math.PI / 180
const V = LAYOUT.void

/** Where the black hole is, seen from the sun. */
export const HOLE = (() => {
  const { distance, longitude, latitude } = LAYOUT.blackHole
  const out = { x: 0, y: 0, z: 0 }
  onPlane(longitude * RAD, Math.cos(latitude * RAD) * distance, out)
  out.y = Math.sin(latitude * RAD) * distance
  return out as Readonly<typeof out>
})()

/** Its direction from the sun, on the flight plane; the sun lies the other way from it. */
const TOWARD = Math.atan2(HOLE.z, HOLE.x)

/** The black hole as a destination, in its own area. */
export const BESIDE: Placed = {
  id: '/dev/null',
  x: 0,
  y: 0,
  z: 0,
  radius: V.radius,
  reach: V.reach,
  landable: true,
  inside: 0,
}

export const EDGES: Record<Area, Edges> = { system: LAYOUT, void: V }

/** Out of the warp: on the solar system's side, a little aside, facing the hole. */
const ARRIVAL: StartSpot = (() => {
  const angle = TOWARD + Math.PI + V.start.aside
  const x = Math.cos(angle) * V.start.out
  const z = Math.sin(angle) * V.start.out
  return { x, z, heading: Math.atan2(x, z) }
})()

/** Where the ship is put in an area: beside the hole, or beside Earth (D-097). */
export const startIn = (area: Area, placed: readonly Placed[]): StartSpot =>
  area === 'void' ? ARRIVAL : startSpot(placed)

/** The heading that leads out of an area, toward the other one. */
export const WAY_OUT: Record<Area, number> = {
  system: Math.atan2(-Math.cos(TOWARD), -Math.sin(TOWARD)),
  void: Math.atan2(Math.cos(TOWARD), Math.sin(TOWARD)),
}

/**
 * The warp on offer at the ship's place: near the solar system's edge on the hole's side, and near
 * the edge of the hole's surroundings. One that shows stays a little longer, so it never flickers.
 */
export function offerAt(
  area: Area,
  ship: { x: number; z: number },
  shown: Offer | null,
): Offer | null {
  const { from, within, keep } = LAYOUT.offer
  const out = Math.hypot(ship.x, ship.z) + (shown ? keep : 0)
  if (area === 'void') return out > V.offer ? 'home' : null
  const aside = Math.abs(wrap(Math.atan2(ship.z, ship.x) - TOWARD))
  return out > from && aside < within + (shown ? keep / from : 0) ? 'far' : null
}
