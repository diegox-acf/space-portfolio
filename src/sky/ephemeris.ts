// Where the planets and the Moon really are on a date (research R2, D-094). Pure functions of a
// date in ms; angles in radians on the ecliptic (J2000), distances in AU. The solar system draws every
// orbit flat; the sky (feature 009, D-142) also needs how far each is tilted.

export type PlanetId =
  'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto'

/** Mean longitude, its rate per century, longitude of perihelion (degrees), eccentricity, AU. */
export type Elements = readonly [L0: number, rate: number, perihelion: number, e: number, a: number]

const RAD = Math.PI / 180
const DAY = 864e5
const CENTURY = 36525
/** The epoch the elements count from: 2000-01-01 12:00. */
const J2000 = Date.UTC(2000, 0, 1, 12)

/** JPL's approximate elements, valid from 1800 to 2050. */
export const ELEMENTS: Record<PlanetId, Elements> = {
  mercury: [252.25032, 149472.67411, 77.4578, 0.20563, 0.3871],
  venus: [181.9791, 58517.81539, 131.60247, 0.00678, 0.72333],
  earth: [100.46457, 35999.37245, 102.93768, 0.01671, 1],
  mars: [-4.55343, 19140.30268, -23.94363, 0.09339, 1.52371],
  jupiter: [34.39644, 3034.74612, 14.72848, 0.04839, 5.20289],
  saturn: [49.95424, 1222.49362, 92.59888, 0.05386, 9.53668],
  uranus: [313.2381, 428.48203, 170.95428, 0.04726, 19.18916],
  neptune: [-55.12003, 218.45946, 44.96476, 0.00859, 30.06992],
  pluto: [238.92881, 145.2078, 224.06676, 0.24883, 39.48212],
}

/** Perihelion and aphelion in AU. */
export const AU_RANGE = (id: PlanetId): [number, number] => {
  const [, , , e, a] = ELEMENTS[id]
  return [a * (1 - e), a * (1 + e)]
}

export const daysSinceJ2000 = (date: number) => (date - J2000) / DAY

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))

/** Kepler's equation E − e·sin E = M, by Newton steps. `mean` is wrapped to −π…π first. */
export function solveKepler(mean: number, e: number): number {
  const m = wrap(mean)
  // Starting from ±π converges for every eccentricity below 1, also the comet's 0.965.
  let E = e > 0.8 ? Math.sign(m || 1) * Math.PI : m + e * Math.sin(m)
  for (let i = 0; i < 40; i++) {
    const step = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E))
    E -= step
    if (Math.abs(step) < 1e-11) break
  }
  return E
}

export interface Heliocentric {
  /** Ecliptic longitude seen from the sun, in radians. */
  longitude: number
  /** Distance from the sun, in AU. */
  distance: number
}

/** The place on an ellipse at a mean anomaly; `perihelion` is its longitude in radians. */
export function onEllipse(
  mean: number,
  e: number,
  a: number,
  perihelion: number,
  out: Heliocentric,
): Heliocentric {
  const E = solveKepler(mean, e)
  const trueAnomaly =
    2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2))
  out.longitude = perihelion + trueAnomaly
  out.distance = a * (1 - e * Math.cos(E))
  return out
}

/** Pass `out` in the frame loop, so nothing is allocated. */
export function heliocentric(
  id: PlanetId,
  date: number,
  out: Heliocentric = { longitude: 0, distance: 0 },
): Heliocentric {
  const [L0, rate, perihelion, e, a] = ELEMENTS[id]
  const mean = L0 + (rate * daysSinceJ2000(date)) / CENTURY - perihelion
  return onEllipse((mean % 360) * RAD, e, a, perihelion * RAD, out)
}

const scratch: Heliocentric = { longitude: 0, distance: 0 }

/** How far east of the sun the Moon stands, seen from Earth: 0 new, π full (radians). */
export function moonFromSun(date: number): number {
  const d = daysSinceJ2000(date)
  const moon = 218.316 + 13.176396 * d + 6.289 * Math.sin(((134.963 + 13.064993 * d) % 360) * RAD)
  // The sun stands opposite the Earth's heliocentric longitude.
  const sun = heliocentric('earth', date, scratch).longitude / RAD + 180
  return wrap(((moon - sun) % 360) * RAD)
}

/** How far an orbit is tilted, and where it climbs through the ecliptic, in degrees (JPL, J2000). */
const TILT: Partial<Record<PlanetId, readonly [tilt: number, node: number]>> = {
  mercury: [7.005, 48.331],
  venus: [3.395, 76.68],
  mars: [1.85, 49.56],
  jupiter: [1.304, 100.474],
  saturn: [2.486, 113.662],
}

/** The planet as seen from the sun: x to the spring point, z to the ecliptic's north, in AU. */
export function fromSun(id: PlanetId, date: number): [number, number, number] {
  const { longitude, distance } = heliocentric(id, date, scratch)
  const [tilt, node] = (TILT[id] ?? [0, 0]).map((angle) => angle * RAD) as [number, number]
  const along = longitude - node
  const [x, y] = [distance * Math.cos(along), distance * Math.sin(along) * Math.cos(tilt)]
  return [
    x * Math.cos(node) - y * Math.sin(node),
    x * Math.sin(node) + y * Math.cos(node),
    distance * Math.sin(along) * Math.sin(tilt),
  ]
}
