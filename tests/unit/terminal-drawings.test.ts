import { describe, expect, test } from 'vitest'
import { patch } from '../../src/terminal/drawings.ts'

// Research R8. Every width from 24 to 80 columns.
const WIDTHS = Array.from({ length: 80 - 24 + 1 }, (_, i) => 24 + i)
const width = (rows: string[]) => Math.max(...rows.map((row) => row.length))

describe('patch', () => {
  test.each(WIDTHS)('fits %i columns', (columns) => {
    const rows = patch(columns)
    expect(rows.length).toBeGreaterThan(0)
    expect(width(rows)).toBeLessThanOrEqual(columns)
    // Only what VT323 has at one width.
    expect(rows.join('')).toMatch(/^[ -~]+$/)
    expect(rows.every((row) => row === row.trimEnd())).toBe(true)
  })

  test('the picked letters, with their margin and rule from 40 columns', () => {
    expect(patch(80)).toEqual([
      ' ####   ###  #####  ####   ###',
      ' #   #   #   #     #      #   #    *',
      ' #   #   #   ####  #  ##  #   #   ***',
      ' #   #   #   #     #   #  #   #    *',
      ' ####   ###  #####  ####   ###',
      ' ------------------------------------',
    ])
    expect(patch(40)).toEqual(patch(80))
  })

  test('without them on a phone, and only a line where the letters no longer fit', () => {
    expect(patch(39)).toHaveLength(5)
    expect(patch(39)[0]).toBe('####   ###  #####  ####   ###')
    expect(patch(36)).toEqual(patch(39))
    expect(patch(35)).toEqual(['* DIEGO *'])
  })
})
