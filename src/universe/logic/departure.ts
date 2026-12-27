import type { Area } from '../../state/journey-store.ts'
import { motion } from '../../../tokens/generated/tokens.ts'
import { LAYOUT } from '../system/layout.ts'
import { WAY_OUT } from './area.ts'
import type { CameraPose } from './cameras.ts'
import { keepOff, wrap, type Body, type FlightState } from './flight.ts'

// The moment before the autopilot's warp (feature 006, R2): the ship slows, turns toward the way out,
// and the camera sinks in behind it. Pure; the scene steps it, then asks for the warp.

export interface DepartureRun {
  /** 0…1. */
  t: number
  from: number
  /** Radians to turn, the short way. */
  turn: number
  speed: number
  /** How far from the area's centre it began: from inside the pull it is carried out. */
  out: number
  area: Area
  /** Where the camera was. */
  camera: CameraPose
}

export function createDeparture(flight: FlightState, area: Area, camera: CameraPose): DepartureRun {
  const { px, py, pz, lx, ly, lz } = camera
  return {
    t: 0,
    from: flight.heading,
    turn: wrap(WAY_OUT[area] - flight.heading),
    speed: flight.speed,
    out: Math.hypot(flight.x, flight.z),
    area,
    camera: { px, py, pz, lx, ly, lz },
  }
}

const { ring } = LAYOUT.void
/** Carried out of the pull, it ends this far past its edge. */
const CLEAR = 1

/** Advances it and moves the ship; true once it faces the way out. */
export function stepDeparture(
  run: DepartureRun,
  flight: FlightState,
  seconds: number,
  ease: (t: number) => number,
  bodies: readonly Body[],
): boolean {
  run.t = Math.min(1, run.t + (seconds * 1000) / motion.duration.depart)
  const k = ease(run.t)
  flight.heading = run.from + run.turn * k
  flight.speed = run.speed * (1 - run.t) * (1 - run.t)
  flight.x -= Math.sin(flight.heading) * flight.speed * seconds
  flight.z -= Math.cos(flight.heading) * flight.speed * seconds
  if (run.area === 'void') {
    const least = run.out >= ring ? ring : run.out + (ring + CLEAR - run.out) * k
    const now = Math.hypot(flight.x, flight.z)
    if (now < least) {
      // Straight out; from the very centre, toward the way out.
      const x = now > 1e-6 ? flight.x / now : -Math.sin(WAY_OUT.void)
      const z = now > 1e-6 ? flight.z / now : -Math.cos(WAY_OUT.void)
      flight.x = x * least
      flight.z = z * least
    }
  } else keepOff(flight, bodies)
  return run.t >= 1
}

/** Low behind the ship, looking up the way it will go (the study's warp camera). */
const LOW = { back: 11, up: 3.4, aside: 1.4, ahead: 20, rise: 4.2 }
const mix = (a: number, b: number, k: number) => a + (b - a) * k

/** The camera on its way there, `ease`d like the turn. */
export function departurePose(
  run: DepartureRun,
  flight: { x: number; z: number },
  ease: (t: number) => number,
  out: CameraPose,
): CameraPose {
  const k = ease(run.t)
  const heading = run.from + run.turn
  const fx = -Math.sin(heading)
  const fz = -Math.cos(heading)
  const { camera } = run
  out.px = mix(camera.px, flight.x - fx * LOW.back - fz * LOW.aside, k)
  out.py = mix(camera.py, LOW.up, k)
  out.pz = mix(camera.pz, flight.z - fz * LOW.back + fx * LOW.aside, k)
  out.lx = mix(camera.lx, flight.x + fx * LOW.ahead, k)
  out.ly = mix(camera.ly, LOW.rise, k)
  out.lz = mix(camera.lz, flight.z + fz * LOW.ahead, k)
  return out
}
