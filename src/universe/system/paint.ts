// Paint grids (research R1, D-094): a planet's surface as a small table of palette colours, built in
// code and read by the toon material without smoothing. Detail in the colours, not in triangles.
import {
  DataTexture,
  LinearMipmapLinearFilter,
  NearestFilter,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
  type MeshToonMaterial,
} from 'three'
import { palette, type PaletteColour } from '../../../tokens/generated/tokens.ts'
import { shared, toonOver } from '../materials/toon.ts'

/** The palette colour at a latitude and longitude, in degrees (longitude −180…180, east positive). */
export type Painter = (latitude: number, longitude: number) => PaletteColour

const MAX_COLUMNS = 144
const MAX_ROWS = 72
const RAD = Math.PI / 180

/** One shared grid per key, laid out the way three's SphereGeometry reads a texture. */
export function paintGrid(
  key: string,
  columns: number,
  rows: number,
  painter: Painter,
): DataTexture {
  if (columns > MAX_COLUMNS || rows > MAX_ROWS)
    throw new Error(`paint grid ${key} is over ${MAX_COLUMNS} × ${MAX_ROWS} cells`)
  return shared(`paint:${key}`, () => {
    const data = new Uint8Array(columns * rows * 4)
    for (let row = 0; row < rows; row++) {
      // Row 0 is the south pole: textures count from the bottom.
      const latitude = ((row + 0.5) / rows) * 180 - 90
      for (let column = 0; column < columns; column++) {
        const longitude = ((column + 0.5) / columns) * 360 - 180
        const colour = parseInt(palette[painter(latitude, longitude)].slice(1), 16)
        data.set(
          [(colour >> 16) & 255, (colour >> 8) & 255, colour & 255, 255],
          (row * columns + column) * 4,
        )
      }
    }
    const grid = new DataTexture(data, columns, rows)
    grid.colorSpace = SRGBColorSpace
    grid.wrapS = RepeatWrapping
    grid.magFilter = NearestFilter
    // Far away a cell is smaller than a pixel: averaged, or the coasts would flicker.
    grid.minFilter = LinearMipmapLinearFilter
    grid.generateMipmaps = true
    // The columns pinch together at the poles: without this the ice would blur. Clamped to the GPU's.
    grid.anisotropy = 16
    grid.needsUpdate = true
    return grid
  })
}

/** The toon material reading a grid. */
export const paintedToon = (key: string, grid: DataTexture): MeshToonMaterial =>
  toonOver(`paint:${key}`, grid)

/** The unit direction of a latitude and longitude on a painted sphere, in the sphere's own axes. */
export function directionAt(latitude: number, longitude: number, out = new Vector3()): Vector3 {
  const la = latitude * RAD
  const lo = longitude * RAD
  return out.set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo))
}
