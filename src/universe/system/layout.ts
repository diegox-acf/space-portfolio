import type { palette } from '../../../tokens/generated/tokens.ts'
import { bodySize, distanceFromSun } from '../logic/scale.ts'

// Where everything sits in the System, in world units (world-3d.md › Layout; the real solar system
// study). One unit is about a ship length; the sun is at the centre and the plane is y = 0 (D-079).
// The planets' own numbers are in bodies.ts.

export type PaletteName = keyof typeof palette

const beltInner = distanceFromSun(2.2)
const beltOuter = distanceFromSun(3.3)

export const LAYOUT = {
  /** 109 Earths across. */
  sun: { radius: bodySize(109) },
  /** The space station's low orbit around Earth. */
  station: { orbit: 1.32, inclination: 51.6, node: 63, minutes: 92.7, radius: 0.4, scale: 0.16 },
  /** The satellites: one per stack category, spread over three orbits. */
  satellites: { orbit: 1.85, inclination: 55, planes: 3, hours: 11.967, radius: 1.95, scale: 1.25 },
  /** The Moon, drawn much closer than it is. */
  moon: { orbit: 2.25 },
  belt: {
    inner: beltInner,
    outer: beltOuter,
    /** The named asteroids (experiments) sit mid-belt and turn with it. */
    orbit: (beltInner + beltOuter) / 2,
    /** The belt turns as one, with the year of a rock at this distance. */
    au: 2.7,
    rocks: { high: 150, medium: 100, low: 50 },
    angles: [0.4, 2.0, 3.6, 5.1],
    colours: ['orange', 'sun', 'teal', 'red'] as PaletteName[],
    radius: 0.7,
  },
  kuiper: {
    inner: distanceFromSun(30),
    outer: distanceFromSun(50),
    au: 40,
    rocks: { high: 90, medium: 60, low: 30 },
  },
  /** Past the Kuiper belt, on their way out. */
  probes: { angles: [0.9, 2.4, 3.9, 5.3], distances: [92, 95, 93, 96], radius: 0.9 },
  /** The made-up comet (D-097): nearest the sun `perihelionIn` years after the visit's date. */
  comet: {
    au: 18,
    eccentricity: 0.965,
    perihelion: 200,
    perihelionIn: 1.4,
    nearest: 0.25,
    radius: 0.9,
  },
  /** Far beyond the system, in the real direction of the galactic centre (ecliptic, degrees). */
  blackHole: { distance: 300, longitude: 266.8, latitude: -5.5, scale: 5, radius: 11 },
  /** The start beside Earth: this far out, this far aside, turned in these steps when not clear. */
  start: { out: 6.4, aside: 1.2, step: 15 },
  /** Past the soft edge the ship slows and turns home; it never goes past the hard limit. */
  edge: 100,
  edgeSoft: 8,
  edgeHard: 110,
  /** The ship keeps this far off a body's surface. */
  bodyPad: 0.9,
} as const
