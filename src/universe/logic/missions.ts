import type { Mission, MissionBody } from '../../lib/missions.ts'

// Where each mission's craft is around its body (data-model.md › Mission, FR-007): a flyby at its
// closest approach on a bent path, an orbiter on a tilted orbit, a lander on the ground, an entry
// probe above the clouds. Pure numbers, in the body's own frame of place (its centre is 0, 0, 0).

export type CraftModel = 'flyby' | 'orbiter' | 'lander' | 'entry'

export interface CraftSpot {
  body: MissionBody
  model: CraftModel
  scale: number
  /** Distance from the body's centre. */
  distance: number
  /** Hours per orbit; only orbiters move by themselves. */
  hours: number
}

/** A place and the direction the craft's top points, plus its turn around that direction. */
export interface CraftPlace {
  x: number
  y: number
  z: number
  ux: number
  uy: number
  uz: number
  turn: number
}

const RAD = Math.PI / 180
const HOUR = 36e5
/** The orbiters' orbits lean this much, so they show against the body. */
const ORBIT_TILT = 0.45
const ORBITER_HOURS = 24
/** Mars's low orbit is a quick one. */
const MARS_HOURS = 2

/** Landing sites: [latitude, longitude] in degrees. The Moon's is Apollo 11's, on the near side. */
const SITE: Partial<Record<MissionBody, readonly [number, number]>> = {
  moon: [0.67, 23.47 - 90],
}
const PLAIN_SITE = [18, 0] as const

/** Everything near the Moon is drawn smaller: Earth is close by. */
const near = (body: MissionBody) =>
  body === 'moon' ? { gap: 0.4, craft: 0.3 } : { gap: 1, craft: 0.5 }

export function craftSpots(
  missions: readonly Mission[],
  radiusOf: (body: MissionBody) => number,
): CraftSpot[] {
  return missions.flatMap(({ body, craft }): CraftSpot[] => {
    const r = radiusOf(body)
    const { gap, craft: scale } = near(body)
    const hours = body === 'mars' ? MARS_HOURS : ORBITER_HOURS
    const at = (model: CraftModel, distance: number): CraftSpot => ({
      body,
      model,
      scale,
      distance,
      hours,
    })
    if (craft === 'flyby') return [at('flyby', r + 0.9 * gap)]
    if (craft === 'lander') return [at('lander', r)]
    const orbiter = at('orbiter', r + (r > 2 ? 0.8 : 0.6) * gap)
    return craft === 'orbiter' ? [orbiter] : [orbiter, at('entry', r + 0.35)]
  })
}

/**
 * Where a craft is on a local date. `spin` is how far its body has turned and `tilt` how far its
 * axis leans (radians); only a lander rides them.
 */
export function placeCraft(
  spot: CraftSpot,
  localDate: number,
  spin: number,
  tilt: number,
  out: CraftPlace,
): CraftPlace {
  const { distance: d } = spot
  out.turn = 0
  if (spot.model === 'orbiter') {
    // Counter-clockwise seen from the north, as nearly everything in the solar system goes.
    const a = ((localDate / (spot.hours * HOUR)) % 1) * Math.PI * 2
    const flat = -Math.sin(a) * d
    out.x = Math.cos(a) * d
    out.y = -flat * Math.sin(ORBIT_TILT)
    out.z = flat * Math.cos(ORBIT_TILT)
    out.ux = 0
    out.uy = Math.cos(ORBIT_TILT)
    out.uz = Math.sin(ORBIT_TILT)
    out.turn = a
    return out
  }
  if (spot.model === 'lander') {
    const [latitude, longitude] = SITE[spot.body] ?? PLAIN_SITE
    const la = latitude * RAD
    const lo = longitude * RAD + spin
    const x = Math.cos(la) * Math.cos(lo)
    const y = Math.sin(la)
    const z = -Math.cos(la) * Math.sin(lo)
    out.ux = x
    out.uy = y * Math.cos(tilt) + z * Math.sin(tilt)
    out.uz = -y * Math.sin(tilt) + z * Math.cos(tilt)
    out.x = out.ux * d
    out.y = out.uy * d
    out.z = out.uz * d
    return out
  }
  const flyby = spot.model === 'flyby'
  out.x = flyby ? d : 0
  out.y = flyby ? 0.2 : d
  out.z = 0
  out.ux = 0
  out.uy = 1
  out.uz = 0
  return out
}

/** The flyby's bent path at `t` from −1 to 1; `t` = 0 is the craft's own place. */
export function flybyPath(
  spot: CraftSpot,
  t: number,
  out: { x: number; y: number; z: number },
): void {
  const k = spot.body === 'moon' ? 0.3 : 1
  out.x = spot.distance + t * t * 2.2 * k
  out.y = 0.2
  out.z = t * 4.2 * k
}
