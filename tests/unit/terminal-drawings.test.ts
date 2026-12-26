import { describe, expect, test } from 'vitest'
import { patch, plot } from '../../src/terminal/drawings.ts'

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

  test('the picked letters, with a rule from 40 columns', () => {
    expect(patch(80)).toEqual([
      '####   ###  #####  ####   ###',
      '#   #   #   #     #      #   #    *',
      '#   #   #   ####  #  ##  #   #   ***',
      '#   #   #   #     #   #  #   #    *',
      '####   ###  #####  ####   ###',
      '------------------------------------',
    ])
    expect(patch(40)).toEqual(patch(80))
  })

  test('without it on a narrow phone, and only a line where the letters no longer fit', () => {
    expect(patch(39)).toHaveLength(5)
    expect(patch(39)[0]).toBe('####   ###  #####  ####   ###')
    expect(patch(36)).toEqual(patch(39))
    expect(patch(35)).toEqual(['* DIEGO *'])
  })
})

describe('plot', () => {
  /** Seconds into its turn. */
  const MOMENTS = [0, 0.09, 1, 2.7, 6]
  test.each(WIDTHS)('fits %i columns at every moment, and never changes its height', (columns) => {
    const heights = new Set<number>()
    for (const time of MOMENTS) {
      const rows = plot(columns, time)
      heights.add(rows.length)
      expect(width(rows)).toBeLessThanOrEqual(Math.min(columns, 62))
      expect(rows.join('\n')).toMatch(/^[ .:\-=+*#%@\n]+$/)
      expect(rows.every((row) => row !== '' && row === row.trimEnd())).toBe(true)
    }
    expect(heights.size).toBe(1)
  })

  test('as wide as there is room for, up to 62, and it fits a laptop’s screen', () => {
    expect(width(plot(62))).toBeGreaterThan(56)
    expect(plot(80)).toEqual(plot(62))
    expect(width(plot(40))).toBeGreaterThan(36)
    expect(plot(80).length).toBeLessThanOrEqual(15)
  })

  test('a dark hole in the middle, and a disk brighter on the side that comes nearer', () => {
    const rows = plot(62)
    const middle = rows[Math.floor(rows.length / 2) - 2]!
    expect(middle.slice(26, 36).trim()).toBe('')
    const light = (part: string) => [...part].reduce((sum, c) => sum + ' .:-=+*#%@'.indexOf(c), 0)
    const front = rows[Math.floor(rows.length / 2)]!.padEnd(62)
    expect(light(front.slice(0, 31))).toBeGreaterThan(light(front.slice(31)))
  })

  test('the disk turns', () => {
    expect(plot(62, 1)).not.toEqual(plot(62, 0))
    expect(plot(62, 0)).toEqual(plot(62))
  })
})
