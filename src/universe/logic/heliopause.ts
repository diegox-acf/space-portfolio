import { planet404Motion as P } from '../../../tokens/generated/planet-404.ts'
import { motion } from '../../../tokens/generated/tokens.ts'
import { LAYOUT } from '../system/layout.ts'
import { stepFlight, wrap, type Body, type Edges, type FlightState } from './flight.ts'
import { planet404Place } from './places.ts'
import type { Placed } from './range.ts'

// The way through the edge to Planet 404 (feature 011, contracts/way-through.md, D-154, D-157): a ship
// that flies at the lamp for three seconds isn't turned back. Pure; the scene keeps the state, and
// calls this only while the visitor has the ship, so a pause holds the time.

const F = motion.flight

/** The planet, whose lamp is what the ship aims for. */
export const PLANET: Readonly<Placed> = planet404Place()

const NONE: Edges = { edge: Infinity, edgeSoft: 1, edgeHard: Infinity }

export interface Way {
  /** Seconds on course; 0 when the ship isn't on it. */
  held: number
  /** Seconds without thrust while it counts. */
  idle: number
  /** Seconds since the edge let go, up to `pass`; null when that isn't just now. */
  since: number | null
}

export const createWay = (): Way => ({ held: 0, idle: 0, since: null })

export const fromSun = (ship: { x: number; z: number }) => Math.hypot(ship.x, ship.z)

/** Off the course: what the edge does from here on is up to where the ship is. */
export function leaveCourse(way: Way): void {
  way.held = 0
  way.idle = 0
}

/** The edge has just let go, by the count or on an autopilot flight. */
export function letGo(way: Way): void {
  leaveCourse(way)
  way.since = 0
}

/** The time after the edge has let go; also while the autopilot flies. */
export function stepSince(way: Way, seconds: number): void {
  if (way.since === null) return
  way.since += seconds
  if (way.since >= P.pass) way.since = null
}

/** W1 to W3a: whether the ship is on the course in this step. */
function onCourse(way: Way, s: FlightState, seconds: number): boolean {
  const dx = PLANET.x - s.x
  const dz = PLANET.z - s.z
  const out = fromSun(s)
  const off = Math.abs(wrap(Math.atan2(-dx, -dz) - s.heading))
  const pushing = s.input.thrust > 0
  if (way.held === 0) {
    // A ship that the edge is already turning can't start.
    if (!pushing || s.speed <= 0 || off >= P.aim) return false
    if (out <= P.from || out >= LAYOUT.edge || asideOf(s) >= P.aside) return false
  } else if (off >= P.keep || out <= P.from) return false
  way.idle = pushing ? 0 : way.idle + seconds
  if (way.idle > P.grace) return false
  if (pushing) way.held += seconds
  return true
}

const { edge, edgeSoft, edgeHard, flare } = LAYOUT.planet404
/** The lane from the edge out to the planet: its direction from the sun, and how long it is. */
const FAR = fromSun(PLANET)
const LANE = { x: PLANET.x / FAR, z: PLANET.z / FAR, long: FAR - LAYOUT.edge }

/** How far aside of the line from the sun to the planet a ship is. */
export const asideOf = (ship: { x: number; z: number }) =>
  Math.abs(ship.x * LANE.z - ship.z * LANE.x)

export const toPlanet = (ship: { x: number; z: number }) =>
  Math.hypot(ship.x - PLANET.x, ship.z - PLANET.z)

const lane = { edge: 0, edgeSoft, edgeHard: 0, x: 0, z: 0 }
/**
 * Where the ship is turned back out there: around the nearest point of the lane, which narrows toward
 * the planet (D-159). No edge ever moves the ship: a hard one starts where it is.
 */
export function edgesOutside(ship: { x: number; z: number }): Readonly<Edges> {
  const along = ship.x * LANE.x + ship.z * LANE.z - LAYOUT.edge
  const at = Math.min(1, Math.max(0, along / LANE.long))
  const from = LAYOUT.edge + at * LANE.long
  lane.x = LANE.x * from
  lane.z = LANE.z * from
  lane.edge = edge + flare * (1 - at)
  const off = Math.hypot(ship.x - lane.x, ship.z - lane.z)
  lane.edgeHard = Math.max(lane.edge + edgeHard - edge, off)
  return lane
}

/**
 * One step of free flight in the solar system, edges included. `passed` once when the ship gets
 * through, `inside` when it is back within the edge.
 */
export function flyNearEdge(
  way: Way,
  s: FlightState,
  seconds: number,
  bodies: readonly Body[],
  reduced: boolean,
  outside: boolean,
): 'passed' | 'inside' | null {
  const dt = Math.min(seconds, F.maxStep)
  if (outside) {
    leaveCourse(way)
    const passing = way.since !== null
    stepSince(way, dt)
    stepFlight(s, dt, bodies, reduced, edgesOutside(s))
    if (passing) s.speed = Math.min(s.speed, P.through)
    return fromSun(s) < LAYOUT.edge ? 'inside' : null
  }
  if (!onCourse(way, s, dt)) {
    leaveCourse(way)
    way.since = null
    stepFlight(s, dt, bodies, reduced)
    return null
  }
  stepFlight(s, dt, bodies, reduced, NONE)
  const top = s.input.boost ? F.boostMax : F.max
  const k = Math.min(1, Math.max(0, (fromSun(s) - P.slowFrom) / (P.slowTo - P.slowFrom)))
  if (k > 0) s.speed = Math.min(s.speed, top + (P.slow - top) * k)
  // Three seconds, and at the edge: a slow ship can be short of it still.
  if (way.held < P.hold || fromSun(s) <= LAYOUT.edge) return null
  letGo(way)
  return 'passed'
}

/** The same two borders on an autopilot flight, which no edge holds. */
export function crossed(
  ship: { x: number; z: number },
  outside: boolean,
  toPlanet: boolean,
): 'passed' | 'inside' | null {
  const out = fromSun(ship) > LAYOUT.edge
  if (outside) return out ? null : 'inside'
  return out && toPlanet ? 'passed' : null
}

export interface LeavingView {
  /** The words show. */
  words: boolean
  /** How many of the nine dots are full; null without a count. */
  dots: number | null
  /** How far the stars stretch, 0…1. */
  stretch: number
}

export const DOTS = 9

/** What shows of it now, written into `out`. */
export function leavingView(way: Way, out: LeavingView): LeavingView {
  if (way.since !== null) {
    out.words = true
    out.dots = null
    out.stretch = 1 - way.since / P.pass
    return out
  }
  const share = Math.min(1, way.held / P.hold)
  out.words = way.held > P.say
  // The last one is full before the edge lets go, or nobody would see it.
  out.dots = Math.ceil(share * DOTS)
  out.stretch = share
  return out
}

const LAMP_ROUND = P.beats.reduce((sum, [seconds = 0]) => sum + seconds, 0)

/** Whether the lamp is lit at a time in seconds: 4 · 0 · 4 (FR-002). */
export function lampLit(time: number): boolean {
  let t = time % LAMP_ROUND
  for (const [seconds = 0, lit] of P.beats) {
    if (t < seconds) return lit === 1
    t -= seconds
  }
  return true
}

/** How much of the lamp shows, by the ship's distance from the sun: 0…1. */
export const lampShows = (out: number) =>
  Math.min(1, Math.max(0, (out - P.lampFrom) / (P.lampTo - P.lampFrom)))
