import { describe, expect, test } from 'vitest'
import { profile } from '../../content/index.ts'
import { formatMonth, formatRange, machineMonth } from '../../src/lib/dates.ts'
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

  test('only a real month gets a machine-readable value', () => {
    expect(machineMonth('2025-06')).toBe('2025-06')
    expect(machineMonth('[2025-06]')).toBeUndefined()
    expect(machineMonth('present')).toBeUndefined()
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
