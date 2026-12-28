import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import {
  apart,
  packStars,
  readCsv,
  readFigures,
  readStars,
  readZones,
} from '../../scripts/sky/build-data.ts'
import { FIGURES } from '../../src/sky/data/figures.ts'
import { STAR_COUNT, STARS } from '../../src/sky/data/stars.ts'
import { ZONES } from '../../src/sky/data/zones.ts'
import { unpackStars } from '../../src/sky/star-list.ts'

// Feature 009 research R1 and R3; data-model.md › Star, › Figure, › Place.
const stars = unpackStars(STARS, STAR_COUNT)
const placeOf = (i: number) => {
  const [x, y, z] = stars.directions.subarray(i * 3, i * 3 + 3) as unknown as [
    number,
    number,
    number,
  ]
  const deg = 180 / Math.PI
  return { ra: (Math.atan2(y, x) * deg + 360) % 360, dec: Math.asin(z) * deg }
}

// J2000 positions and brightness, from any star chart.
const BRIGHT: [string, number, number, number][] = [
  ['Sirius', 101.287, -16.716, -1.46],
  ['Canopus', 95.988, -52.696, -0.74],
  ['Arcturus', 213.915, 19.182, -0.05],
  ['Vega', 279.235, 38.784, 0.03],
  ['Capella', 79.172, 45.998, 0.08],
  ['Rigel', 78.634, -8.202, 0.13],
  ['Procyon', 114.825, 5.225, 0.34],
  ['Betelgeuse', 88.793, 7.407, 0.42],
  ['Achernar', 24.429, -57.237, 0.46],
  ['Hadar', 210.956, -60.373, 0.61],
  ['Altair', 297.696, 8.868, 0.77],
  ['Aldebaran', 68.98, 16.509, 0.86],
  ['Antares', 247.352, -26.432, 0.96],
  ['Spica', 201.298, -11.161, 0.97],
  ['Pollux', 116.329, 28.026, 1.14],
  ['Fomalhaut', 344.413, -29.622, 1.16],
  ['Deneb', 310.358, 45.28, 1.25],
  ['Mimosa', 191.93, -59.689, 1.25],
  ['Regulus', 152.093, 11.967, 1.39],
  ['Polaris', 37.955, 89.264, 1.98],
]

describe('the star file', () => {
  test.each(BRIGHT)('%s is in its place', (_name, ra, dec, mag) => {
    let near = 0
    for (let i = 1; i < stars.count; i++)
      if (apart(placeOf(i), { ra, dec }) < apart(placeOf(near), { ra, dec })) near = i
    expect(apart(placeOf(near), { ra, dec })).toBeLessThan(0.02)
    expect(Math.abs(stars.mag[near]! - mag)).toBeLessThan(0.3)
  })

  test('holds every star the eye can see, brightest first', () => {
    expect(stars.count).toBeGreaterThan(4800)
    expect(stars.count).toBeLessThan(5100)
    expect([...stars.mag]).toEqual([...stars.mag].sort((a, b) => a - b))
    expect(stars.mag[0]).toBeCloseTo(-1.46, 1)
    expect(stars.mag.at(-1)).toBeLessThanOrEqual(6.01)
    // Magnitude 5, where the low device tier stops.
    const low = stars.mag.filter((m) => m <= 5).length
    expect(low).toBeGreaterThan(1500)
    expect(low).toBeLessThan(1750)
    expect(stars.tint.every((t) => t >= 0 && t <= 1)).toBe(true)
  })

  test('a damaged file is noticed', () => {
    expect(() => unpackStars(STARS.slice(0, -8), STAR_COUNT)).toThrow(/damaged/)
  })
})

describe('the figures', () => {
  test('55 of them, from star to star, with every star in the star file', () => {
    expect(FIGURES).toHaveLength(55)
    expect(new Set(FIGURES.map(([name]) => name)).size).toBe(55)
    for (const [name, points, lines] of FIGURES) {
      const count = points.length / 2
      expect(lines.length % 2, name).toBe(0)
      expect(new Set(lines), name).toEqual(new Set(Array.from({ length: count }, (_, i) => i)))
      for (let p = 0; p < count; p++) {
        const at = { ra: points[p * 2]!, dec: points[p * 2 + 1]! }
        let best = 9
        for (let i = 0; i < stars.count; i++) best = Math.min(best, apart(placeOf(i), at))
        expect(best, `${name}, star ${p}`).toBeLessThan(0.02)
      }
    }
  })

  test('the brightest come first, so their names win a place first', () => {
    expect(FIGURES[0]![0]).toBe('Canis Major')
  })
})

describe('the time zones', () => {
  const zones = new Map(
    ZONES.split('\n').map((line) => {
      const [zone, lat, lon] = line.split(' ')
      return [zone!, [Number(lat), Number(lon)] as const]
    }),
  )

  test('every zone the browser can report has a place', () => {
    const cities = Intl.supportedValuesOf('timeZone').filter((zone) => /^[A-Z]\w+\//.test(zone))
    expect(cities.length).toBeGreaterThan(400)
    expect(cities.filter((zone) => !zone.startsWith('Etc/') && !zones.has(zone))).toEqual([])
  })

  test('places are right, and old spellings lead to the same one', () => {
    expect(zones.get('Europe/Madrid')).toEqual([40.4, -3.7])
    expect(zones.get('America/La_Paz')).toEqual([-16.5, -68.2])
    expect(zones.get('Asia/Calcutta')).toEqual(zones.get('Asia/Kolkata'))
  })
})

describe('the builder', () => {
  const at = (s: string) => `http://www.wikidata.org/entity/${s}`
  const numbers = readCsv(
    `s,code,ra,dec\n${at('Q1')},HR 1,10,20\n${at('Q2')},HR 2,10.005,20\n${at('Q3')},HR 92,6,64\n${at('Q4')},"HR 4",370,-30\n${at('Q5')},HR 5,50,5\n`,
  )
  const light = readCsv(
    `s,m,f\n${at('Q1')},3,${at('Q4892529')}\n${at('Q1')},3.9,${at('Q6746395')}\n${at('Q2')},4,${at('Q4892529')}\n${at('Q3')},1,${at('Q4892529')}\n${at('Q4')},2,${at('Q4892529')}\n${at('Q5')},6.4,${at('Q4892529')}\n`,
  )

  test('sorts by brightness; doubles, faint stars and the old supernova stay out', () => {
    const found = readStars(numbers, light)
    expect(found.map((star) => star.hr)).toEqual([4, 1])
    expect(found[0]!.ra).toBe(10)
    expect(found[1]!.tint).toBeCloseTo(0.5)
    const back = unpackStars(packStars(found), 2)
    expect(back.mag[1]).toBe(3)
    expect(back.directions[5]).toBeCloseTo(Math.sin((20 * Math.PI) / 180), 4)
  })

  test('names the star a figure is missing', () => {
    const letters = readCsv(`s,code\n${at('Q1')},α Tst\n${at('Q4')},β² Tst\n`)
    const list = readStars(numbers, light)
    expect(readFigures('Tst|Test|α β α', letters, list)).toEqual([
      { name: 'Test', points: [10, 20, 10, -30], lines: [0, 1, 1, 0] },
    ])
    expect(() => readFigures('Tst|Test|α γ', letters, list)).toThrow('no star for Tst.γ')
  })

  test('reads places south, west and through old names', () => {
    const tab = '# comment\nBO\t-1630-06809\tAmerica/La_Paz\nXX\t+0000+00000\tEtc/None\n'
    expect(readZones(tab, 'Link\tAmerica/La_Paz\tAmerica/Old\n')).toEqual([
      'America/La_Paz -16.5 -68.2',
      'America/Old -16.5 -68.2',
    ])
  })

  test('our own lines are the source of the figures', () => {
    const source = readFileSync('scripts/sky/figures.txt', 'utf8').trim().split('\n')
    expect(source.map((line) => line.split('|')[1]).sort()).toEqual(
      FIGURES.map(([name]) => name).sort(),
    )
  })
})
