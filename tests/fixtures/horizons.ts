import type { PlanetId } from '../../src/universe/logic/ephemeris.ts'

// research R2: NASA JPL Horizons, heliocentric longitude, ecliptic J2000, degrees.
export const DATES = ['2010-06-15', '2026-12-23', '2027-07-01', '2030-01-01', '2050-01-01'] as const
export const HORIZONS: Record<PlanetId, readonly number[]> = {
  mercury: [15.7, 253.6, 293.6, 102.7, 123.8],
  venus: [178.7, 126.9, 70.7, 96.9, 281.2],
  earth: [263.7, 90.8, 278.6, 100.2, 100.1],
  mars: [189.7, 124.5, 209.1, 337.8, 198.1],
  jupiter: [349.3, 137.7, 152.6, 222.2, 117.1],
  saturn: [184.0, 13.6, 20.2, 52.9, 298.5],
  uranus: [357.4, 63.6, 65.8, 76.4, 167.1],
  neptune: [326.7, 3.2, 4.3, 9.8, 54.3],
  pluto: [273.9, 304.6, 305.4, 309.5, 338.0],
}
/** The Moon seen from Earth: degrees east of the sun, on the same dates. */
export const MOON = [33.8, 164.9, 316.9, 317.8, 97.9]
