import { afterEach, describe, expect, test, vi } from 'vitest'
import { cityOf, deviceZone } from '../../src/sky/city.ts'
import { ZONES } from '../../src/sky/data/zones.ts'
import { GREENWICH, placeOfZone } from '../../src/sky/place.ts'

// data-model.md › Place; research R3 (FR-013).
afterEach(() => vi.restoreAllMocks())

describe('the city on the sign', () => {
  test.each([
    ['Europe/Madrid', 'Madrid'],
    ['America/La_Paz', 'La Paz'],
    ['America/Argentina/Buenos_Aires', 'Buenos Aires'],
    ['Asia/Calcutta', 'Kolkata'],
    ['Europe/Kiev', 'Kyiv'],
    ['Australia/Victoria', 'Melbourne'],
    ['Asia/Saigon', 'Ho Chi Minh City'],
  ])('%s is %s', (zone, city) => expect(cityOf(zone)).toBe(city))

  test.each(['UTC', 'Etc/GMT+3', 'GMT', '', undefined])('%s has none: Greenwich', (zone) =>
    expect(cityOf(zone)).toBe('Greenwich'),
  )

  test('every name reads like a name', () => {
    const names = ZONES.split('\n').map((line) => cityOf(line.split(' ')[0]))
    expect(names.filter((name) => !/^\p{Lu}[\p{L}’. -]+$/u.test(name))).toEqual([])
    // The longest one still has to fit on the sign and in the caption.
    expect(Math.max(...names.map((name) => name.length))).toBeLessThanOrEqual(20)
  })

  test('a browser that hides its zone', () => {
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(cityOf(deviceZone())).toBe('Greenwich')
  })
})

describe('the place', () => {
  test('a zone has its city’s place, an old spelling the same one', () => {
    expect(placeOfZone('America/La_Paz')).toEqual({
      lat: -16.5,
      lon: -68.2,
      from: 'zone',
      name: 'La Paz',
    })
    expect(placeOfZone('Asia/Calcutta')).toEqual(placeOfZone('Asia/Kolkata'))
  })

  test.each(['UTC', 'Europe/Nowhere', 'Europe', undefined])('%s: Greenwich', (zone) =>
    expect(placeOfZone(zone)).toEqual(GREENWICH),
  )

  test('the first and the last line of the table are found too', () => {
    const lines = ZONES.split('\n')
    for (const line of [lines[0]!, lines.at(-1)!])
      expect(placeOfZone(line.split(' ')[0]).from).toBe('zone')
  })
})
