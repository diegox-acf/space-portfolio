import { describe, expect, test } from 'vitest'
import { columnsIn, hasMore, isNarrow, screenStart, turnPage } from '../../src/terminal/fit.ts'

// Research R7: what code decides about the text on the screen.
test('how many characters fit', () => {
  expect(columnsIn(800, 8.4)).toBe(95)
  expect(columnsIn(8.39, 8.4)).toBe(0)
  // Before the font is measured, or in a hidden tab.
  expect(columnsIn(0, 0)).toBe(0)
})

test('a name and its note share a line from 48 columns', () => {
  expect([47, 48].map(isNarrow)).toEqual([true, false])
})

describe('where the screen starts after a command', () => {
  const view = 100
  test('a short one: the screen shows the end', () => {
    expect(screenStart({ top: 500, height: 40, view, total: 540 })).toBe(440)
  })
  test('one longer than the screen starts at its own first line', () => {
    expect(screenStart({ top: 500, height: 300, view, total: 800 })).toBe(500)
  })
  test('all of it fits: the top', () => {
    expect(screenStart({ top: 20, height: 30, view, total: 50 })).toBe(0)
  })
})

test('MORE shows while a line is left below, not for part of a pixel', () => {
  expect(hasMore({ at: 0, view: 100, total: 200 })).toBe(true)
  expect(hasMore({ at: 99.4, view: 100, total: 200 })).toBe(false)
  expect(hasMore({ at: 0, view: 100, total: 100 })).toBe(false)
})

test('a page keeps one line of the last one, and stays inside the text', () => {
  const screen = { view: 100, total: 330, line: 20 }
  expect(turnPage({ ...screen, at: 0 }, 1)).toBe(80)
  expect(turnPage({ ...screen, at: 200 }, 1)).toBe(230)
  expect(turnPage({ ...screen, at: 50 }, -1)).toBe(0)
  // A screen of one line still moves.
  expect(turnPage({ view: 20, total: 330, line: 20, at: 0 }, 1)).toBe(20)
})
