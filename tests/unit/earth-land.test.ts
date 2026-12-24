import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { buildModule, landShare, rasterize, type LandTopology } from '../../scripts/earth-land.ts'
import { landAt, landBits, LAND_COLUMNS, LAND_ROWS } from '../../src/universe/logic/land.ts'

// contracts/commands.md › scripts/earth-land.ts; research R4.
const square = JSON.parse(
  readFileSync('tests/fixtures/earth-land/square.json', 'utf8'),
) as LandTopology

describe('the land map (FR-005)', () => {
  test('is 144 × 72 and covers the real share of the surface', () => {
    expect([LAND_COLUMNS, LAND_ROWS]).toEqual([144, 72])
    const bits = landBits()
    expect(bits).toHaveLength(144 * 72)
    const share = landShare(bits, 144, 72)
    expect(share).toBeGreaterThan(0.27)
    expect(share).toBeLessThan(0.31)
  })

  // [place, latitude, longitude, land?]
  test.each([
    ['the Sahara', 23, 10, true],
    ['Greenland', 72, -42, true],
    ['Australia', -25, 134, true],
    ['Siberia, just west of the date line', 67, 175, true],
    ['Siberia, across the date line', 66.5, -175, true],
    ['Antarctica', -85, 60, true],
    ['the open Pacific', 0, -150, false],
    ['the mid-Atlantic', 20, -40, false],
    ['the North Pole', 89, 0, false],
  ])('%s', (_place, latitude, longitude, land) => {
    expect(landAt(latitude, longitude)).toBe(land)
  })

  test('longitudes go around', () => {
    expect(landAt(23, 370)).toBe(landAt(23, 10))
    expect(landAt(67, -185)).toBe(landAt(67, 175))
  })
})

describe('scripts/earth-land.ts', () => {
  test('a square of land comes out as a square', () => {
    // 0–40° E, 0–30° N on a 36 × 18 grid: 4 columns by 3 rows of 10° cells.
    const bits = rasterize(square, 36, 18)
    const cells: [number, number][] = []
    bits.forEach((land, i) => land && cells.push([i % 36, Math.floor(i / 36)]))
    expect(cells).toHaveLength(12)
    expect(new Set(cells.map(([column]) => column))).toEqual(new Set([18, 19, 20, 21]))
    expect(new Set(cells.map(([, row]) => row))).toEqual(new Set([6, 7, 8]))
  })

  test('a share of land outside 27–31 % is refused', () => {
    expect(() => buildModule(square)).toThrow(/share of land/)
  })
})
