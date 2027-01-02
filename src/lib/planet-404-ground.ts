// Planet 404's ground (feature 011, research R10): one list of patches for the 3D planet, the flat
// drawing and the patch. No 3D code here.
import type { PaletteColour } from '../../tokens/generated/tokens.ts'

/** A patch of ice: degrees; `size` is half its height, and it is `WIDE` times as wide. */
export interface Patch {
  lat: number
  lon: number
  size: number
  colour: PaletteColour
}

export const GROUND: PaletteColour = 'muted'
export const ICE: PaletteColour = 'cream'
const WIDE = 1.7

/** The study's patches (P3), the later ones on top. */
export const PATCHES: readonly Patch[] = [
  { lat: 7, lon: -180, size: 16, colour: 'horizon' },
  { lat: -41, lon: -164, size: 18, colour: 'horizon' },
  { lat: 4, lon: 6, size: 19, colour: 'horizon' },
  { lat: 33, lon: -79, size: 22, colour: 'horizon' },
  { lat: 14, lon: -129, size: 20, colour: 'horizon' },
  { lat: 14, lon: 118, size: 13, colour: 'horizon' },
  { lat: -27, lon: -102, size: 20, colour: 'horizon' },
  { lat: 3, lon: 20, size: 15, colour: 'horizon' },
  { lat: -34, lon: -69, size: 12, colour: 'horizon' },
  { lat: -7, lon: -110, size: 14, colour: 'teal' },
  { lat: 11, lon: -175, size: 16, colour: 'teal' },
  { lat: 39, lon: 8, size: 13, colour: 'teal' },
  { lat: 17, lon: 165, size: 16, colour: 'teal' },
  { lat: -20, lon: -173, size: 15, colour: 'teal' },
  { lat: 21, lon: 162, size: 8, colour: 'teal' },
  { lat: -42, lon: 108, size: 14, colour: 'teal' },
]

const RAD = Math.PI / 180
const wrap = (degrees: number) => ((((degrees + 180) % 360) + 360) % 360) - 180

/** A patch's half height at an angle around its middle: uneven, and different for each. */
const edgeOf = ({ lat, lon, size }: Patch, angle: number) =>
  size * (0.72 + 0.28 * Math.sin(angle * 3 + lon) * Math.cos(angle * 2 + lat))

const SCALLOP = 11.25
/** The latitude where an ice cap ends at a longitude: a row of round scallops. */
function capEnd(cap: 'north' | 'south', longitude: number): number {
  const k = Math.floor((longitude + 180) / SCALLOP)
  const off = longitude + 180 - (k + 0.5) * SCALLOP
  const depth = 6 + 3 * Math.sin(k * 2)
  const drop = depth * Math.sqrt(Math.max(0, 1 - (off / SCALLOP) ** 2))
  return cap === 'north' ? 72 - drop : -76 + drop / 2
}

/** The ground's colour at a latitude and longitude, in degrees: the 3D planet's paint grid. */
export function planetColour(latitude: number, longitude: number): PaletteColour {
  if (latitude > capEnd('north', longitude) || latitude < capEnd('south', longitude)) return ICE
  let colour = GROUND
  for (const patch of PATCHES) {
    const x = wrap(longitude - patch.lon) / WIDE
    const y = latitude - patch.lat
    // No patch reaches past its size: most of them need no more than this.
    if (Math.abs(x) > patch.size || Math.abs(y) > patch.size) continue
    if (Math.hypot(x, y) < edgeOf(patch, Math.atan2(y, x))) colour = patch.colour
  }
  return colour
}

export interface FlatShape {
  colour: PaletteColour
  /** An SVG path in a circle of radius 100 around 0, 0. */
  d: string
}

/**
 * The same ground seen from one side, as flat shapes (the poster, the patch). What lies behind is
 * pushed out to the rim, so a shape over the rim ends there.
 */
export function flatGround(fromLatitude: number, fromLongitude: number): FlatShape[] {
  const sin0 = Math.sin(fromLatitude * RAD)
  const cos0 = Math.cos(fromLatitude * RAD)
  const shapes: FlatShape[] = []
  const add = (colour: PaletteColour, points: readonly (readonly [number, number])[]) => {
    let seen = false
    const path = points.map(([latitude, longitude]) => {
      const la = latitude * RAD
      const lo = (longitude - fromLongitude) * RAD
      let x = Math.cos(la) * Math.sin(lo)
      let y = cos0 * Math.sin(la) - sin0 * Math.cos(la) * Math.cos(lo)
      const front = sin0 * Math.sin(la) + cos0 * Math.cos(la) * Math.cos(lo) > 0
      seen ||= front
      if (!front) {
        const out = Math.hypot(x, y) || 1
        x /= out
        y /= out
      }
      return `${Math.round(x * 100)} ${Math.round(-y * 100)}`
    })
    if (seen) shapes.push({ colour, d: `M${path.join('L')}Z` })
  }
  for (const patch of PATCHES)
    add(
      patch.colour,
      Array.from({ length: 24 }, (_, i) => {
        const angle = (i / 24) * Math.PI * 2
        const half = edgeOf(patch, angle)
        return [patch.lat + Math.sin(angle) * half, patch.lon + Math.cos(angle) * half * WIDE]
      }),
    )
  for (const cap of ['north', 'south'] as const)
    add(
      ICE,
      Array.from({ length: 96 }, (_, i) => {
        const longitude = -180 + i * 3.75
        return [capEnd(cap, longitude), longitude]
      }),
    )
  return shapes
}
