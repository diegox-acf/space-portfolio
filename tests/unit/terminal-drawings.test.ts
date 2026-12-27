import { describe, expect, test } from 'vitest'
import { feeding, patch, plot } from '../../src/terminal/drawings.ts'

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

// Feature 006, terminal.md (D-118).
describe('feeding the void', () => {
  type Screen = Partial<Parameters<typeof feeding>[1]>
  const at = (text: string, columns: number, ms: number, screen: Screen = {}) =>
    feeding(text, { columns, ...screen }, ms)
  const rowsAt = (...args: Parameters<typeof at>) =>
    at(...args)?.map((runs) => runs.map((run) => run.text).join(''))
  const lettersAt = (...args: Parameters<typeof at>) =>
    at(...args)!
      .flat()
      .filter((run) => run.bright)
      .map((run) => run.text)
      .join('')
  /** How many characters wide each row is on the screen. */
  const widths = (...args: Parameters<typeof at>) =>
    at(...args)!.map((runs) => runs.reduce((sum, run) => sum + (run.box ?? run.text.length), 0))

  test.each(WIDTHS)('fits %i columns from the first moment to the last', (columns) => {
    const text = 'x'.repeat(200)
    let ms = 0
    for (let rows = rowsAt(text, columns, 0); rows; rows = rowsAt(text, columns, (ms += 66))) {
      expect(width(rows)).toBeLessThanOrEqual(Math.min(columns, 61))
      expect(rows.length).toBeLessThanOrEqual(columns >= 61 ? 13 : 11)
    }
    expect(ms).toBeGreaterThan(3400)
    expect(ms).toBeLessThan(5000)
  })

  test('61 by 13 where it fits, 39 by 11 on a phone', () => {
    const size = (columns: number) => {
      const rows = rowsAt('hi', columns, 0)!
      return [width(rows), rows.length]
    }
    expect(size(80)).toEqual([61, 13])
    expect(size(60)).toEqual([39, 11])
    expect(size(38)).toEqual([37, 11])
  })

  test('the text stands on the top row, then all of it falls in, and the drawing folds up', () => {
    expect(rowsAt('my old bug', 80, 0)![0]!.trim()).toBe('my old bug')
    expect(lettersAt('my old bug', 80, 400)).toBe('my old bug')
    // On its way, around the hole.
    const later = at('my old bug', 80, 1500)!
    expect(later.slice(1).some((runs) => runs.some((run) => run.bright))).toBe(true)
    expect(lettersAt('my old bug', 80, 3300)).toBe('')
    expect(rowsAt('my old bug', 80, 3500)!.length).toBeLessThan(13)
    expect(rowsAt('my old bug', 80, 4200)).toBeUndefined()
  })

  test('a hole in the middle, which never changes, and a disk that glints', () => {
    const [one, two] = [rowsAt('', 80, 0)!, rowsAt('', 80, 500)!]
    expect(one[6]!.slice(27, 34).trim()).toBe('')
    expect(two).not.toEqual(one)
    expect(one.join('')).toMatch(/^[ .:\-=+*#@]+$/)
  })

  test('whole signs, and Hebrew from the right', () => {
    expect(lettersAt('👨‍👩‍👧!', 80, 0)).toBe('👨‍👩‍👧!')
    expect(lettersAt('שלום', 80, 0)).toBe('םולש')
  })

  test.each([
    '🐛🐛🐛🐛',
    '日本語のバグ',
    'مرحبا بالعالم',
    'שלום עולם',
    'é, ü'.repeat(3),
    '🐛'.repeat(60),
  ])('signs of other fonts have a box each, so no row grows: %s', (text) => {
    for (const columns of [38, 80])
      for (let ms = 0; ms < 3300; ms += 66)
        for (const row of widths(text, columns, ms)) expect(row).toBe(columns === 80 ? 61 : 37)
  })

  test('never higher than the screen: a small one above a phone’s keyboard', () => {
    const height = (room: number) => rowsAt('hi', 40, 0, { room })!.length
    expect([20, 11, 10, 6, 5, 3, 1].map(height)).toEqual([11, 11, 9, 5, 5, 3, 3])
    const small = rowsAt('hi', 40, 0, { room: 5 })!
    expect(small[0]!.trim()).toContain('hi')
    expect(small.join('')).toContain('@')
    expect(rowsAt('hi', 40, 4500, { room: 5 })).toBeUndefined()
  })

  test('still, under reduced motion: it stands there for a second', () => {
    const still = true
    expect(rowsAt('bye', 80, 900, { still })).toEqual(rowsAt('bye', 80, 0, { still }))
    expect(rowsAt('bye', 80, 0, { still })![0]!.trim()).toBe('bye')
    expect(at('bye', 80, 1000, { still })).toBeNull()
  })
})
