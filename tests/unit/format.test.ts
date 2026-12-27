import { describe, expect, test } from 'vitest'
import { profile } from '../../content/index.ts'
import { formatMonth, formatRange, machineDate } from '../../src/lib/dates.ts'
import { pageTitle } from '../../src/lib/metadata.ts'

describe('months (ISO dates, data-model.md › Placeholders)', () => {
  test.each([
    ['2025-06', '2025-06'],
    ['[2025-06]', '[2025-06]'],
    ['present', 'present'],
  ])('formatMonth(%s) shows %s', (value, shown) => {
    expect(formatMonth(value)).toBe(shown)
  })

  test('a range uses an en dash', () => {
    expect(formatRange('2021-03', 'present')).toBe('2021-03 – present')
    expect(formatRange('[2019-03]', '[2020-01]')).toBe('[2019-03] – [2020-01]')
  })

  test('only a real year, month or day gets a machine-readable value', () => {
    for (const value of ['2025', '2025-06', '2026-12-17']) expect(machineDate(value)).toBe(value)
    for (const value of ['[2025-06]', '[2026-12-17]', 'present', '2025-13', '2026-12-32'])
      expect(machineDate(value)).toBeUndefined()
  })
})

describe('page titles (contracts/routes.md)', () => {
  test('a page title is "<page> · <nickname>"', () => {
    expect(pageTitle('About')).toBe(`About · ${profile.nickname}`)
    expect(pageTitle('404')).toBe(`404 · ${profile.nickname}`)
  })
  test('the home page title is "<nickname> · <full name>"', () => {
    expect(pageTitle()).toBe(`${profile.nickname} · ${profile.fullName}`)
    expect(pageTitle()).toBe('Diegox · Diego Adrian Charca Flores')
  })
})
