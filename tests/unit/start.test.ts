import { describe, expect, test } from 'vitest'
import { experiments, extras, projects, roles, stack } from '../../content/index.ts'
import { direction } from '../../src/universe/logic/flight.ts'
import { createPlaces } from '../../src/universe/logic/places.ts'
import { nearestInRange } from '../../src/universe/logic/range.ts'
import { startSpot, usualSpot } from '../../src/universe/logic/start.ts'
import { buildScenery, buildWorld } from '../../src/universe/logic/world.ts'

// Where every flight starts (FR-010, D-097, research R14).
const lists = { projects, experiments, extras, roles, stack }
const world = buildWorld(lists)
const scenery = buildScenery(lists)
const DAY = 864e5
const FIRST = Date.UTC(2026, 11, 23)

describe('startSpot', () => {
  test('every day for 20 years: nothing in range, beside Earth, facing the sun', () => {
    let usual = 0
    let days = 0
    const bad: string[] = []
    for (let date = FIRST; date < Date.UTC(2046, 11, 23); date += DAY) {
      const { placed, bodies } = createPlaces(world, scenery, date)
      const spot = startSpot(placed)
      const day = new Date(date).toISOString().slice(0, 10)
      if (nearestInRange(spot, placed, null)) bad.push(`${day} in range`)
      const gap = Math.hypot(spot.x - bodies.earth.x, spot.z - bodies.earth.z)
      if (Math.abs(gap - Math.hypot(6.4, 1.2)) > 1e-6) bad.push(`${day} not beside Earth`)
      const facing = direction(spot.heading)
      const toSun = Math.hypot(spot.x, spot.z)
      if ((-spot.x * facing.x - spot.z * facing.z) / toSun < 0.9999) bad.push(`${day} heading`)
      const first = usualSpot(placed)
      const same = Math.hypot(first.x - spot.x, first.z - spot.z) < 1e-9
      if (same) usual++
      else if (!nearestInRange(first, placed, null)) bad.push(`${day} left a clear usual spot`)
      days++
    }
    expect(bad).toEqual([])
    expect(days).toBe(7305)
    expect(usual).toBeGreaterThan(6900)
  }, 30_000)

  test('when Mars is close, the ship starts elsewhere around Earth', () => {
    const { placed } = createPlaces(world, scenery, Date.UTC(2027, 1, 20, 12))
    const [spot, usual] = [startSpot(placed), usualSpot(placed)]
    expect(Math.hypot(spot.x - usual.x, spot.z - usual.z)).toBeGreaterThan(1)
  })
})
