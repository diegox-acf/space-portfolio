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
  probes: {
    angles: [0.9, 2.4, 3.9, 5.3],
    distances: [92, 95, 93, 96],
    radius: 0.9,
    /** Where the one that heard the signal is: nearest to Planet 404 (D-155). */
    signal: 3,
  },
  /** The made-up comet (D-097): nearest the sun `perihelionIn` years after the visit's date. */
  comet: {
    au: 18,
    eccentricity: 0.965,
    perihelion: 200,
    perihelionIn: 1.4,
    nearest: 0.25,
    /** What a pointer can hit and the prompt counts from; the rock itself is `rock`. */
    radius: 0.9,
    rock: 0.6,
    /** `share` of `grows` / its distance from the sun, between the two. */
    trail: { grows: 300, shortest: 4, longest: 12, share: 0.8 },
  },
  /**
   * Far beyond the system, in the real direction of the galactic centre (ecliptic, degrees). Its
   * hole is `hole` across the middle seen from here; `radius` is what a pointer can hit.
   */
  blackHole: { distance: 300, longitude: 266.8, latitude: -5.5, hole: 5.2, radius: 11 },
  /**
   * Beside the black hole, which stands at the origin there (D-119, D-121; the /dev/null study).
   * `ring`: the pull begins, unmarked. `radius` and `reach`: what the autopilot and the land prompt
   * count it as, so the ship rests at 29 and the prompt shows within 36. `offer`: the prompt home.
   */
  void: {
    hole: 4,
    disk: 16.8,
    ring: 24,
    caught: 4.6,
    radius: 18.4,
    reach: 17.6,
    start: { out: 42, aside: 0.2 },
    edge: 70,
    edgeSoft: 8,
    edgeHard: 78,
    offer: 62,
  },
  /**
   * Planet 404 in the direction of Planet Nine's predicted far point (D-153), a long flight past the
   * edge, where the map's scale ends (D-159). Out there the ship is held in a lane from the edge to the
   * planet: `edge` to each side of it at the planet, `flare` more where it begins.
   */
  planet404: {
    longitude: 44,
    distance: 220,
    radius: 1.5,
    edge: 22,
    edgeSoft: 5,
    edgeHard: 27,
    flare: 24,
    /** Lost beside it (feature 011, N1): this far from its middle, on the sun's side. */
    lost: 6.4,
  },
  /** By hand, the warp to the black hole is offered from here, on its side (D-121). */
  offer: { from: 92, within: 0.6, keep: 3 },
  /** The start beside Earth: this far out, this far aside, turned in these steps when not clear. */
  start: {
    out: 6.4,
    aside: 1.2,
    step: 15,
    /** Autopilot home turns, from this share of the flight on, to face as it will rest there. */
    turnFrom: 0.55,
  },
  /** Past the soft edge the ship slows and turns home; it never goes past the hard limit. */
  edge: 100,
  edgeSoft: 8,
  edgeHard: 110,
  /** The ship keeps this far off a body's surface. */
  bodyPad: 0.9,
} as const
