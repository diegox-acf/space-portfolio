import type { palette } from '../../../tokens/generated/tokens.ts'

// Where everything sits in the System, in world units (research R7; the flight study's layout).
// One unit is about a ship length; the sun is at the centre and the plane is y = 0 (D-079).

export type PaletteName = keyof typeof palette

export const LAYOUT = {
  sun: { radius: 3 },
  ring: { orbit: 5.6, size: 0.5, satellites: 20 },
  station: { orbit: 8.6, angle0: 2.4, period12: 140, size: 0.9 },
  /** The relay beacon rides the station's holder, this far out to its side. */
  beacon: { offset: 2.6, size: 0.8 },
  planets: {
    /** Orbit slots, newest project closest. */
    orbits: [12, 15.5, 19, 30.5, 35, 39.5],
    size: { S: 1.0, M: 1.35, L: 1.75 },
    angle0: (slot: number) => 0.7 + slot * 2.15,
    /** A project without a palette colour takes its slot's. */
    colours: ['teal', 'orange', 'red', 'cream', 'tealInk', 'orange'] as PaletteName[],
  },
  belt: {
    inner: 23,
    outer: 27,
    /** The named asteroids (experiments) sit mid-belt and turn with it. */
    orbit: 25,
    period: 420,
    rocks: { high: 150, medium: 100, low: 50 },
    angles: [0.4, 2.0, 3.6, 5.1],
    colours: ['orange', 'sun', 'teal', 'red'] as PaletteName[],
    size: 0.7,
  },
  nebula: { orbit: 47, angle0: 2.75, size: 4 },
  probes: { orbit: 51, step: 3, angles: [1.0, 1.8, 4.3, 5.3], size: 0.9 },
  blackHole: { orbit: 56, angle0: -0.75, size: 2.2 },
  /** Past the soft edge the ship slows and turns home; it never goes past the hard limit. */
  edge: 60,
  edgeSoft: 8,
  edgeHard: 70,
  /** The ship keeps this far off a body's surface. */
  bodyPad: 0.9,
} as const
