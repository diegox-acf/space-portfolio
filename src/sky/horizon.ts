// From the sky's own directions to what somebody sees from a place at a moment (feature 009,
// research R2, R6). A direction here is [north, west, up], one unit long.

export type Vec = [number, number, number]
/** Three rows: what to multiply x, y and z by to get north, west and up. */
export type Turn = readonly [Vec, Vec, Vec]

/** Where somebody stands, in degrees. */
export interface Spot {
  lat: number
  lon: number
}

const RAD = Math.PI / 180
const DAY = 864e5
const J2000 = Date.UTC(2000, 0, 1, 12)
/** How far the Earth leans, in degrees. */
const LEAN = 23.4393
/** How far the spring point moves along the ecliptic in a century, in degrees. */
const DRIFT = 1.39697

const sin = (degrees: number) => Math.sin(degrees * RAD)
const cos = (degrees: number) => Math.cos(degrees * RAD)
export const centuries = (time: number) => (time - J2000) / DAY / 36525

/** `a` after `b`. */
const after = (a: Turn, b: Turn): Turn =>
  a.map((row) =>
    [0, 1, 2].map((k) => row[0] * b[0][k]! + row[1] * b[1][k]! + row[2] * b[2][k]!),
  ) as unknown as Turn

/** From the equator of the day to the horizon: the Earth's turn and the latitude. */
function fromEquator(time: number, { lat, lon }: Spot): Turn {
  const star = 280.46062 + (360.98564737 * (time - J2000)) / DAY + lon
  return [
    [-sin(lat) * cos(star), -sin(lat) * sin(star), cos(lat)],
    [sin(star), -cos(star), 0],
    [cos(lat) * cos(star), cos(lat) * sin(star), sin(lat)],
  ]
}

const LEANED: Turn = [
  [1, 0, 0],
  [0, cos(LEAN), -sin(LEAN)],
  [0, sin(LEAN), cos(LEAN)],
]
const UPRIGHT: Turn = [
  [1, 0, 0],
  [0, cos(LEAN), sin(LEAN)],
  [0, -sin(LEAN), cos(LEAN)],
]
const drifted = (time: number): Turn => {
  const angle = DRIFT * centuries(time)
  return [
    [cos(angle), -sin(angle), 0],
    [sin(angle), cos(angle), 0],
    [0, 0, 1],
  ]
}

/** For the Moon: the ecliptic of the day. */
export const fromEclipticOfDay = (time: number, spot: Spot): Turn =>
  after(fromEquator(time, spot), LEANED)
/** For the planets: the ecliptic of J2000. */
export const fromEcliptic = (time: number, spot: Spot): Turn =>
  after(fromEclipticOfDay(time, spot), drifted(time))
/** For the stars: the equator of J2000. */
export const fromStars = (time: number, spot: Spot): Turn =>
  after(fromEcliptic(time, spot), UPRIGHT)

export const turned = (turn: Turn, x: number, y: number, z: number): Vec => [
  turn[0][0] * x + turn[0][1] * y + turn[0][2] * z,
  turn[1][0] * x + turn[1][1] * y + turn[1][2] * z,
  turn[2][0] * x + turn[2][1] * y + turn[2][2] * z,
]

export const unit = ([x, y, z]: Vec): Vec => {
  const length = Math.hypot(x, y, z)
  return [x / length, y / length, z / length]
}

/** Degrees from north through east, and above the horizon. */
export function azAlt([north, west, up]: Vec): { az: number; alt: number } {
  return {
    az: (Math.atan2(-west, north) / RAD + 360) % 360,
    alt: Math.atan2(up, Math.hypot(north, west)) / RAD,
  }
}

export const direction = (az: number, alt: number): Vec => [
  cos(alt) * cos(az),
  -cos(alt) * sin(az),
  sin(alt),
]

/** A star chart's place (J2000), one unit long. */
export const onEquator = (ra: number, dec: number): Vec => [
  cos(dec) * cos(ra),
  cos(dec) * sin(ra),
  sin(dec),
]

/** Degrees between two directions of any length. */
export function between(a: Vec, b: Vec): number {
  const [p, q] = [unit(a), unit(b)]
  const chord = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
  return (2 * Math.asin(Math.min(1, chord / 2))) / RAD
}
