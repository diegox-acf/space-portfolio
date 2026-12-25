import { LAND, LAND_COLUMNS, LAND_ROWS } from '../system/earth-land.ts'

// Reads the generated land map (research R4): is there land at a latitude and longitude?

export { LAND_COLUMNS, LAND_ROWS }

let decoded: Uint8Array | undefined

/** One value per cell: row 0 in the north, column 0 at 180° W; 1 is land. */
export function landBits(): Uint8Array {
  if (decoded) return decoded
  const bytes = atob(LAND)
  return (decoded = Uint8Array.from(
    { length: LAND_COLUMNS * LAND_ROWS },
    (_, i) => (bytes.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1,
  ))
}

/** Degrees; longitudes go around, latitudes stop at the poles. */
export function landAt(latitude: number, longitude: number): boolean {
  const column = Math.floor((((((longitude + 180) % 360) + 360) % 360) / 360) * LAND_COLUMNS)
  const row = Math.min(LAND_ROWS - 1, Math.max(0, Math.floor(((90 - latitude) / 180) * LAND_ROWS)))
  return landBits()[row * LAND_COLUMNS + Math.min(LAND_COLUMNS - 1, column)] === 1
}
