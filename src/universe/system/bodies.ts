// The real bodies of the solar system (data-model.md › Body; values from the real system study): real
// radii, tilts, days and moons. Paint picks palette colours by latitude and longitude, in degrees.
import type { PaletteColour } from '../../../tokens/generated/tokens.ts'
import { ELEMENTS, type Elements, type PlanetId } from '../../sky/ephemeris.ts'
import { landAt } from '../logic/land.ts'
import { seeded } from '../logic/random.ts'
import { bodySize, moonSize } from '../logic/scale.ts'
import type { Painter } from './paint.ts'

export type BodyId = PlanetId | 'moon'

export interface MoonOf {
  /** Real radius ÷ Earth's. */
  radius: number
  /** Real days per orbit; negative goes backwards. */
  days: number
  /** Drawn orbit, closer than the real one. */
  orbit: number
  colour: PaletteColour
}

/** A ring from `inner` to `outer`, in planet radii. */
export type Ring = readonly [inner: number, outer: number, colour: PaletteColour]

export interface BodyData {
  id: BodyId
  elements?: Elements
  /** Real radius ÷ Earth's. */
  radius: number
  size: number
  /** Degrees. */
  tilt: number
  /** Hours per turn; negative spins backwards. */
  dayHours: number
  moons: readonly MoonOf[]
  rings: readonly Ring[]
  /** Paint grid cells. */
  cells: readonly [columns: number, rows: number]
  paint: Painter
}

const RAD = Math.PI / 180
const wrap = (degrees: number) => ((((degrees + 180) % 360) + 360) % 360) - 180

type Band = readonly [from: number, to: number, colour: PaletteColour]
/** Latitude bands over a base colour. */
const bands =
  (base: PaletteColour, list: readonly Band[]): Painter =>
  (latitude) =>
    list.find(([from, to]) => latitude >= from && latitude < to)?.[2] ?? base

/** Inside an oval spot; places and half sizes in degrees. */
const inSpot = (
  la: number,
  lo: number,
  at: readonly [number, number],
  size: readonly [number, number],
) => Math.hypot((la - at[0]) / size[0], wrap(lo - at[1]) / size[1]) < 1

type Round = readonly [latitude: number, longitude: number, radius: number]
/** Degrees between two places on a sphere. */
function apart(la1: number, lo1: number, la2: number, lo2: number): number {
  const cos =
    Math.sin(la1 * RAD) * Math.sin(la2 * RAD) +
    Math.cos(la1 * RAD) * Math.cos(la2 * RAD) * Math.cos((lo1 - lo2) * RAD)
  return Math.acos(Math.min(1, Math.max(-1, cos))) / RAD
}

function craters(base: PaletteColour, dark: PaletteColour, count: number, seed: number): Painter {
  const random = seeded(seed)
  const list = Array.from({ length: count }, (): Round => [
    Math.asin(random() * 1.8 - 0.9) / RAD,
    random() * 360 - 180,
    11 + random() * 14,
  ])
  return (la, lo) => {
    let pick = base
    for (const [cla, clo, r] of list) {
      const gap = apart(la, lo, cla, clo)
      if (gap < r * 0.74) pick = dark
      else if (gap < r) pick = 'ink'
    }
    return pick
  }
}

// ── Earth ───────────────────────────────────────────────────────────────────────────────────────
const DESERTS: readonly (readonly [number, number, number, number])[] = [
  [15, 31, -16, 33], // Sahara
  [15, 31, 37, 58], // Arabia
  [-30, -20, 121, 141], // Australia
  [39, 46, 96, 112], // Gobi
]
export const desertAt = (la: number, lo: number) =>
  DESERTS.some(([a, b, c, d]) => la > a && la < b && lo > c && lo < d)
export const iceAt = (la: number, lo: number) =>
  la < -63 || la > 80 || (la > 61 && lo > -72 && lo < -20 && landAt(la, lo))
/** One cell of the land map: a land cell beside the sea is coast. */
const CELL = 2.5
const earth: Painter = (la, lo) => {
  if (iceAt(la, lo)) return 'paper'
  if (!landAt(la, lo)) return 'horizon'
  const coast = [
    [CELL, 0],
    [-CELL, 0],
    [0, CELL],
    [0, -CELL],
  ].some(([a, b]) => !landAt(la + a!, lo + b!))
  if (desertAt(la, lo)) return 'sun'
  return coast ? 'tealInk' : 'teal'
}

// ── The Moon: selenographic latitude and east longitude ───────────────────────────────────────────
const MARIA: readonly Round[] = [
  [10, -55, 19],
  [33, -17, 11],
  [28, 17, 8],
  [8, 30, 9],
  [17, 59, 5.5],
  [-8, 52, 6.5],
  [-21, -17, 7],
  [56, -18, 4.5],
  [56, 12, 4.5],
  [-15, 35, 4],
  [-24, -39, 4],
]
/** Tycho, Copernicus and Kepler, bright young craters. */
const RAYED: readonly Round[] = [
  [-43, -11, 2.6],
  [10, -20, 2.4],
  [8, -38, 2.2],
]
const moon: Painter = (la, lo) => {
  // The near side faces +Z, a quarter turn from the paint's own zero.
  const near = wrap(lo + 90)
  if (RAYED.some(([a, b, r]) => apart(la, near, a, b) < r)) return 'paper'
  return MARIA.some(([a, b, r]) => apart(la, near, a, b) < r) ? 'horizon' : 'cream'
}

const body = (
  id: BodyId,
  radius: number,
  tilt: number,
  dayHours: number,
  cells: BodyData['cells'],
  paint: Painter,
  more: Partial<Pick<BodyData, 'moons' | 'rings'>> = {},
): BodyData => ({
  id,
  ...(id === 'moon' ? {} : { elements: ELEMENTS[id] }),
  radius,
  size: id === 'moon' ? moonSize : bodySize(radius),
  tilt,
  dayHours,
  cells,
  paint,
  moons: [],
  rings: [],
  ...more,
})

const WIDE = [64, 40] as const

export const BODIES: Record<BodyId, BodyData> = {
  mercury: body('mercury', 0.383, 0.03, 1407.6, [48, 30], craters('cream', 'orangeInk', 10, 3)),
  venus: body(
    'venus',
    0.949,
    177.4,
    5832.5,
    WIDE,
    bands('sun', [
      [-60, -44, 'cream'],
      [-20, -8, 'cream'],
      [14, 26, 'cream'],
      [46, 60, 'cream'],
    ]),
  ),
  earth: body('earth', 1, 23.44, 23.934, [144, 72], earth),
  moon: body('moon', 0.273, 0, 655.7, [96, 60], moon),
  mars: body(
    'mars',
    0.532,
    25.2,
    24.62,
    WIDE,
    (la, lo) => {
      if (Math.abs(la) > 72) return 'paper'
      const dark = Math.sin(lo * RAD * 3 + 1) * Math.cos(la * RAD * 4) > 0.45
      return dark && Math.abs(la) < 40 ? 'orangeInk' : 'red'
    },
    {
      moons: [
        { radius: 0.0018, days: 0.319, orbit: 1.0, colour: 'cream' },
        { radius: 0.001, days: 1.263, orbit: 1.3, colour: 'cream' },
      ],
    },
  ),
  jupiter: body(
    'jupiter',
    11.21,
    3.1,
    9.93,
    WIDE,
    (() => {
      const base = bands('cream', [
        [-48, -36, 'orangeInk'],
        [-30, -16, 'orange'],
        [-10, -4, 'cream'],
        [6, 18, 'orange'],
        [26, 34, 'orangeInk'],
        [44, 56, 'orange'],
      ])
      // The Great Red Spot.
      return (la, lo) => (inSpot(la, lo, [-22, 69], [6, 18]) ? 'red' : base(la, lo))
    })(),
    {
      moons: [
        { radius: 0.286, days: 1.769, orbit: 3.2, colour: 'sun' }, // Io
        { radius: 0.245, days: 3.551, orbit: 3.75, colour: 'paper' }, // Europa
        { radius: 0.413, days: 7.155, orbit: 4.35, colour: 'cream' }, // Ganymede
        { radius: 0.378, days: 16.689, orbit: 4.95, colour: 'horizon' }, // Callisto
      ],
    },
  ),
  saturn: body(
    'saturn',
    9.45,
    26.7,
    10.7,
    WIDE,
    bands('sun', [
      [-40, -28, 'orange'],
      [-12, -6, 'cream'],
      [8, 16, 'orange'],
      [30, 42, 'cream'],
    ]),
    {
      moons: [{ radius: 0.404, days: 15.945, orbit: 5.9, colour: 'orange' }], // Titan
      rings: [
        [1.22, 1.25, 'ink'],
        [1.25, 1.52, 'cream'],
        [1.53, 1.95, 'paper'],
        [2.03, 2.26, 'sun'],
        [2.26, 2.3, 'ink'],
      ],
    },
  ),
  // Spins the usual way around an axis tipped past level, so it turns backwards (97.8°).
  uranus: body('uranus', 4.01, 97.8, 17.24, WIDE, bands('teal', [[60, 90, 'cream']]), {
    rings: [[1.95, 2.0, 'tealInk']],
  }),
  neptune: body(
    'neptune',
    3.88,
    28.3,
    16.11,
    WIDE,
    (la, lo) =>
      inSpot(la, lo, [-20, 0], [7, 20]) ? 'ink' : la > 22 && la < 30 ? 'teal' : 'horizon',
    { moons: [{ radius: 0.212, days: -5.877, orbit: 2.5, colour: 'paper' }] }, // Triton
  ),
  pluto: body('pluto', 0.186, 122.5, 153.3, [48, 30], (la, lo) =>
    // Tombaugh Regio, the bright heart.
    inSpot(la, lo, [0, 172], [22, 26]) ? 'paper' : 'orange',
  ),
}

export const PLANETS = (Object.keys(ELEMENTS) as PlanetId[]).map((id) => BODIES[id])
