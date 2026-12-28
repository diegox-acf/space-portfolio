import { describe, expect, test } from 'vitest'
import { ZONES } from '../../src/sky/data/zones.ts'
import { phaseName } from '../../src/sky/phase.ts'
import { GREENWICH, placeOfZone } from '../../src/sky/place.ts'
import { figuresUp, tonightAt } from '../../src/sky/tonight.ts'
import {
  byDay,
  forWhom,
  heightOf,
  moonLight,
  moonPlace,
  sideOf,
  titleOf,
  whereIs,
} from '../../src/sky/words.ts'

// data-model.md › Tonight, › In words; contracts/tonight.md.
const madrid = placeOfZone('Europe/Madrid')

describe('the Moon’s eight names', () => {
  test.each([
    [0, 'new moon'],
    [6, 'new moon'],
    [7, 'waxing crescent'],
    [83, 'waxing crescent'],
    [84, 'first quarter'],
    [120, 'waxing gibbous'],
    [174, 'full moon'],
    [186, 'full moon'],
    [200, 'waning gibbous'],
    [270, 'last quarter'],
    [300, 'waning crescent'],
    [353.9, 'waning crescent'],
    [354, 'new moon'],
    [359.9, 'new moon'],
  ])('%s° east of the sun: %s', (age, name) => expect(phaseName(age)).toBe(name))
})

describe('in words', () => {
  test('eight directions', () => {
    expect([0, 22, 23, 90, 135, 180, 225, 270, 337, 338, 359, -45].map(sideOf)).toEqual([
      'north',
      'north',
      'north-east',
      'east',
      'south-east',
      'south',
      'south-west',
      'west',
      'north-west',
      'north',
      'north',
      'north-west',
    ])
  })
  test('four heights', () => {
    expect([1, 19.9, 20, 49.9, 50, 74.9, 75, 90].map(heightOf)).toEqual([
      'low',
      'low',
      'halfway up',
      'halfway up',
      'high',
      'high',
      'almost overhead',
      'almost overhead',
    ])
    expect(whereIs({ az: 130, alt: 60 })).toBe('high in the south-east')
  })
})

describe('tonight', () => {
  test('Madrid on a January evening, as NASA’s numbers say', () => {
    const tonight = tonightAt(madrid, Date.parse('2027-01-20T21:00:00Z'))
    expect(tonight.moment.why).toBe('now')
    expect(moonLight(tonight.moon)).toBe('waxing gibbous, 96 % lit')
    expect(moonPlace(tonight.moon)).toBe('high in the south-east')
    expect(tonight.planets.map(({ name }) => name)).toEqual(['Mars', 'Jupiter', 'Saturn'])
    expect(tonight.figures).toEqual(expect.arrayContaining(['Orion', 'Taurus', 'Gemini']))
    expect(tonight.figures).not.toContain('Crux')
    expect(titleOf(tonight.place)).toBe('Tonight’s sky from Madrid')
    expect(byDay(tonight.moment)).toBeNull()
    expect(forWhom(tonight)).toBe('Madrid, now')
  })

  test('by day it says so, and what it is for', () => {
    const tonight = tonightAt(madrid, Date.parse('2027-01-20T12:00:00Z'))
    expect(byDay(tonight.moment)).toBe('The sun is up; showing tonight at 22:00')
    expect(forWhom(tonight)).toBe('Madrid, tonight at 22:00')
  })

  test('an exact location isn’t named', () => {
    const place = { lat: 1, lon: 2, from: 'exact', name: 'your location' } as const
    const tonight = tonightAt(place, Date.parse('2027-01-20T21:00:00Z'))
    expect(titleOf(place)).toBe('Tonight’s sky from your location')
    expect(forWhom(tonight)).toMatch(/^your location, /)
    expect(titleOf(GREENWICH)).toBe('Tonight’s sky from Greenwich')
  })

  test('no planet up is an empty list, below the horizon isn’t named', () => {
    const hours = Array.from({ length: 24 * 366 }, (_, hour) =>
      tonightAt(madrid, Date.parse('2027-01-01T00:00:00Z') + hour * 36e5),
    )
    const quiet = hours.filter(({ planets }) => planets.length === 0)
    expect(quiet.length).toBeGreaterThan(0)
    expect(quiet.length).toBeLessThan(hours.length)
    expect(hours.every(({ planets }) => planets.every(({ alt }) => alt > 0))).toBe(true)
    expect(moonPlace(hours.find(({ moon }) => !moon.up)!.moon)).toBe('below the horizon')
  })
})

test('from every place, at every hour of four days in the year, at least five whole figures are up (SC-003)', () => {
  const places = [
    ...new Map(
      ZONES.split('\n').map((line) => {
        const { lat, lon } = placeOfZone(line.split(' ')[0])
        return [`${lat} ${lon}`, { lat, lon }]
      }),
    ).values(),
  ]
  let fewest = 99
  for (const day of ['2026-12-21', '2027-03-21', '2027-06-21', '2027-09-23'])
    for (let hour = 0; hour < 24; hour++)
      for (const spot of places)
        fewest = Math.min(
          fewest,
          figuresUp(Date.parse(`${day}T00:00:00Z`) + hour * 36e5, spot).length,
        )
  expect(fewest).toBeGreaterThanOrEqual(5)
}, 20_000)
