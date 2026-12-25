import { describe, expect, test } from 'vitest'
import { newestFirst } from '../../content/index.ts'
import { MISSION_BODIES, missionFor, missions } from '../../src/lib/missions.ts'
import { craftSpots, flybyPath, placeCraft } from '../../src/universe/logic/missions.ts'

// data-model.md › Mission; contracts/world.md; FR-007, FR-023.
type Scope = 'S' | 'M' | 'L'
const project = (n: number, scope: Scope = 'M', date = `20${40 - n}-01`) => ({
  slug: `p-${n}`,
  title: `P ${n}`,
  scope,
  date,
})
const many = (count: number, scope: Scope = 'M') =>
  Array.from({ length: count }, (_, i) => project(i + 1, scope))

describe('missions', () => {
  test('go to the bodies nearest home, newest first', () => {
    expect(missions(many(8)).map((m) => m.body)).toEqual([
      'moon',
      'venus',
      'mars',
      'mercury',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
    ])
    expect(MISSION_BODIES).toHaveLength(8)
  })

  test('the scope picks the craft; from Jupiter outward a big one carries an entry probe', () => {
    expect(missions(many(8, 'S')).every((m) => m.craft === 'flyby')).toBe(true)
    expect(missions(many(8, 'M')).every((m) => m.craft === 'orbiter')).toBe(true)
    expect(missions(many(8, 'L')).map((m) => m.craft)).toEqual([
      ...Array<string>(4).fill('lander'),
      ...Array<string>(4).fill('orbiter-probe'),
    ])
  })

  test('one, six and eight projects; more never crash and keep to eight', () => {
    expect(missions(many(1)).map((m) => m.project)).toEqual(['p-1'])
    expect(missions(many(6))).toHaveLength(6)
    expect(missions(many(8))).toHaveLength(8)
    expect(missions(many(11))).toHaveLength(8)
    expect(missions([])).toEqual([])
  })

  test('projects with the same date keep the site’s order (by title)', () => {
    const list = newestFirst(
      [project(2, 'M', '2030-01'), project(1, 'M', '2030-01')],
      (p) => p.date,
    )
    expect(missions(list).map((m) => m.project)).toEqual(['p-1', 'p-2'])
  })

  test('only the first is the newest, and the kicker says so', () => {
    const [first, second] = missions([project(1, 'L'), project(2, 'M')])
    expect(first).toMatchObject({ newest: true, kicker: 'The Moon · lander mission · newest' })
    expect(second).toMatchObject({ newest: false, kicker: 'Venus · orbiter mission' })
    expect(missions(many(5, 'L'))[4]!.kicker).toBe('Jupiter · orbiter + entry probe mission')
    expect(missions(many(3, 'S'))[2]!.kicker).toBe('Mars · flyby mission')
  })

  test('missionFor finds a project’s mission', () => {
    const list = many(3)
    expect(missionFor(list, 'p-3')?.body).toBe('mars')
    expect(missionFor(list, 'nope')).toBeUndefined()
  })
})

describe('where the craft are (FR-007)', () => {
  const place = () => ({ x: 0, y: 0, z: 0, ux: 0, uy: 0, uz: 0, turn: 0 })
  const list = (scopes: ('S' | 'M' | 'L')[]) =>
    missions(scopes.map((scope, i) => ({ slug: `p${i}`, scope })))
  const spots = (scopes: ('S' | 'M' | 'L')[], radius = 1) => craftSpots(list(scopes), () => radius)

  test('one craft per mission, and an entry probe with the orbiter past the belt', () => {
    expect(spots(['L', 'M', 'S', 'L', 'L']).map((s) => [s.body, s.model])).toEqual([
      ['moon', 'lander'],
      ['venus', 'orbiter'],
      ['mars', 'flyby'],
      ['mercury', 'lander'],
      ['jupiter', 'orbiter'],
      ['jupiter', 'entry'],
    ])
  })

  test('a lander stands on the ground, pointing up', () => {
    const [spot] = spots(['L'], 0.42)
    const out = placeCraft(spot!, 0, 1.2, 0.3, place())
    expect(Math.hypot(out.x, out.y, out.z)).toBeCloseTo(0.42, 6)
    expect(Math.hypot(out.ux, out.uy, out.uz)).toBeCloseTo(1, 6)
    expect(out.x / 0.42).toBeCloseTo(out.ux, 6)
  })

  test('an orbiter keeps its distance and goes around counter-clockwise', () => {
    const spot = spots(['S', 'M'])[1]!
    const a = placeCraft(spot, 0, 0, 0, place())
    const b = placeCraft(spot, (spot.hours * 36e5) / 8, 0, 0, place())
    for (const p of [a, b]) expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(spot.distance, 6)
    expect(a.z).toBeCloseTo(0, 6)
    expect(b.z).toBeLessThan(0)
  })

  test('a flyby sits on its bent path at the closest point', () => {
    const [spot] = spots(['S'], 1)
    const at = placeCraft(spot!, 0, 0, 0, place())
    const path = { x: 0, y: 0, z: 0 }
    flybyPath(spot!, 0, path)
    expect(path).toEqual({ x: at.x, y: at.y, z: at.z })
    for (const t of [-1, -0.5, 0.5, 1]) {
      flybyPath(spot!, t, path)
      expect(Math.hypot(path.x, path.z)).toBeGreaterThan(spot!.distance)
    }
  })
})
