// The sun, the Moon and the bright planets from a place at a moment, with our own formulas (feature
// 009, research R2, D-142): the solar system's planets, and a short series for the Moon.
import { fromSun, type PlanetId } from './ephemeris.ts'
import {
  azAlt,
  between,
  centuries,
  fromEcliptic,
  fromEclipticOfDay,
  turned,
  unit,
  type Spot,
  type Vec,
} from './horizon.ts'

export const PLANETS = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'] as const
export type PlanetName = (typeof PLANETS)[number]

export interface Seen {
  /** North, west, up; one unit long. */
  toward: Vec
  az: number
  alt: number
}
export interface MoonSeen extends Seen {
  /** How much of it is lit, in per cent. */
  lit: number
  /** Degrees east of the sun: 0 is new, 180 full. */
  age: number
}

const RAD = Math.PI / 180
const EARTH_KM = 6371
const AU_KM = 149597870.7
const sin = (degrees: number) => Math.sin((degrees % 360) * RAD)
const cos = (degrees: number) => Math.cos((degrees % 360) * RAD)

const seen = (toward: Vec): Seen => ({ toward: unit(toward), ...azAlt(toward) })

/** From the Earth's middle on the ecliptic of the day: degrees and km. */
function moonPlace(time: number) {
  const T = centuries(time)
  const D = 297.85019 + 445267.1114 * T // from the sun
  const M = 357.52911 + 35999.05029 * T // the sun along its path
  const m = 134.9634 + 477198.86751 * T // the Moon along its path
  const F = 93.2721 + 483202.01752 * T // from where it crosses the ecliptic
  const lon =
    218.31645 +
    481267.88123 * T +
    6.2888 * sin(m) +
    1.274 * sin(2 * D - m) +
    0.6583 * sin(2 * D) +
    0.2136 * sin(2 * m) -
    0.1851 * sin(M) -
    0.1143 * sin(2 * F) +
    0.0588 * sin(2 * D - 2 * m) +
    0.0571 * sin(2 * D - M - m) +
    0.0533 * sin(2 * D + m) +
    0.0458 * sin(2 * D - M) -
    0.0409 * sin(M - m)
  const lat =
    5.1281 * sin(F) +
    0.2806 * sin(m + F) +
    0.2777 * sin(m - F) +
    0.1732 * sin(2 * D - F) +
    0.0554 * sin(2 * D - m + F) +
    0.0463 * sin(2 * D - m - F)
  const km = 385001 - 20905 * cos(m) - 3699 * cos(2 * D - m) - 2956 * cos(2 * D)
  return { lon, lat, km }
}

/** Where the sun or a planet is, in AU, from the Earth. */
function fromEarth(id: PlanetId | 'sun', time: number): Vec {
  const [x, y, z] = fromSun('earth', time)
  const [X, Y, Z] = id === 'sun' ? [0, 0, 0] : fromSun(id, time)
  return [X - x, Y - y, Z - z]
}

export function sunAt(time: number, spot: Spot): Seen {
  return seen(turned(fromEcliptic(time, spot), ...fromEarth('sun', time)))
}

export function planetAt(name: PlanetName, time: number, spot: Spot): Seen {
  const id = name.toLowerCase() as PlanetId
  return seen(turned(fromEcliptic(time, spot), ...fromEarth(id, time)))
}

export function moonAt(time: number, spot: Spot): MoonSeen {
  const { lon, lat, km } = moonPlace(time)
  const toward = turned(
    fromEclipticOfDay(time, spot),
    km * cos(lat) * cos(lon),
    km * cos(lat) * sin(lon),
    km * sin(lat),
  )
  // It is near enough that it matters where on the Earth somebody stands.
  toward[2] -= EARTH_KM
  const sun = fromEarth('sun', time)
  const sunKm = Math.hypot(...sun) * AU_KM
  const apart = between(toward, turned(fromEcliptic(time, spot), ...sun)) * RAD
  const corner = Math.atan2(
    sunKm * Math.sin(apart),
    Math.hypot(...toward) - sunKm * Math.cos(apart),
  )
  // The sun's place on the ecliptic of the day.
  const sunLon = Math.atan2(sun[1], sun[0]) / RAD + 1.39697 * centuries(time)
  return {
    ...seen(toward),
    lit: ((1 + Math.cos(corner)) / 2) * 100,
    age: (((lon - sunLon) % 360) + 360) % 360,
  }
}
