import { describe, expect, test } from 'vitest'
import { experiments, extras, projects, roles, stack } from '../../content/index.ts'
import { arrivalDistance } from '../../src/universe/logic/autopilot.ts'
import { createPlaces } from '../../src/universe/logic/places.ts'
import { createRangeTracker, nearestInRange, type Placed } from '../../src/universe/logic/range.ts'
import { buildScenery, buildWorld } from '../../src/universe/logic/world.ts'

// Which destination gets the land prompt (FR-017, research R5).
const spot = (
  id: string,
  x: number,
  radius = 1,
  reach = 2,
  more: Partial<Placed> = {},
): Placed => ({
  id,
  x,
  y: 0,
  z: 0,
  radius,
  reach,
  landable: true,
  inside: 0,
  ...more,
})
const placed = [spot('/a', 0), spot('/b', 6, 2, 4)]

describe('nearestInRange', () => {
  test('the closest relative to its own reach wins', () => {
    // 1.5 from /a's surface (of 2), 1.5 from /b's (of 4).
    expect(nearestInRange({ x: 2.5, z: 0 }, placed, null)).toBe('/b')
    expect(nearestInRange({ x: 1.2, z: 0 }, placed, null)).toBe('/a')
  })

  test('outside every range: none', () => {
    expect(nearestInRange({ x: 30, z: 0 }, placed, null)).toBeNull()
  })

  test('height doesn’t count: the ship flies on the plane', () => {
    expect(nearestInRange({ x: 0, z: 0 }, [spot('/up', 0, 0.4, 0.9, { y: 3 })], null)).toBe('/up')
  })

  test('what can’t be landed on is never in range', () => {
    expect(
      nearestInRange({ x: 0, z: 0 }, [spot('/no', 0, 1, 2, { landable: false })], null),
    ).toBeNull()
  })

  test('where the autopilot brought the ship wins while it rests there, then the closest', () => {
    expect(nearestInRange({ x: 2.5, z: 0 }, placed, '/a', true)).toBe('/a')
    // Even far off: the station goes around Earth while the ship rests.
    expect(nearestInRange({ x: 50, z: 0 }, placed, '/a', true)).toBe('/a')
    expect(nearestInRange({ x: 2.5, z: 0 }, placed, '/a')).toBe('/b')
  })

  test('the last place keeps its range at least as far out as the autopilot stops', () => {
    const small = [spot('/small', 0, 0.4, 0.9)]
    const stop = { x: arrivalDistance(0.4), z: 0 }
    expect(nearestInRange(stop, small, null)).toBeNull()
    expect(nearestInRange(stop, small, '/small')).toBe('/small')
    expect(nearestInRange({ x: 9, z: 0 }, small, '/small')).toBeNull()
  })
})

describe('near Earth (FR-017)', () => {
  const lists = { projects, experiments, extras, roles, stack }
  const DATE = Date.UTC(2026, 11, 23, 12)
  const places = createPlaces(buildWorld(lists), buildScenery(lists), DATE)
  const { earth, moon } = places.bodies
  const station = places.placed.find((p) => p.id === '/experience')!
  /** A point beside Earth, away from both the Moon and the station. */
  const clear = (distance: number) => {
    const away = Math.atan2(
      -(moon.z - earth.z) / 2.25 - (station.z - earth.z) / 1.32,
      -(moon.x - earth.x) / 2.25 - (station.x - earth.x) / 1.32,
    )
    return { x: earth.x + Math.cos(away) * distance, z: earth.z + Math.sin(away) * distance }
  }

  test('beside Earth is Contact, just outside the satellites is Stack', () => {
    expect(nearestInRange(clear(2.3), places.placed, null)).toBe('/contact')
    expect(nearestInRange(clear(3.1), places.placed, null)).toBe('/stack')
  })

  test('what was in range before never blocks the closer one', () => {
    // Fly in by hand: Stack first, then Earth itself; also after the autopilot stopped at Stack.
    expect(nearestInRange(clear(2.3), places.placed, '/stack')).toBe('/contact')
    expect(nearestInRange(clear(3.1), places.placed, '/contact')).toBe('/stack')
  })

  test('beside the station is Experience', () => {
    // At the widest point of its orbit: over the poles it passes above Earth, not beside it.
    let out = 0
    for (let s = 0; s < 80 && out < 1.25; s++) {
      places.update(DATE, DATE + (s / 80) * 92.7 * 60e3)
      const [x, z] = [station.x - earth.x, station.z - earth.z]
      // Not on the Moon's side, where its mission is the closer one.
      out = x * (moon.x - earth.x) + z * (moon.z - earth.z) < 0 ? Math.hypot(x, z) : 0
    }
    const k = 2 / out
    const beside = {
      x: earth.x + (station.x - earth.x) * k,
      z: earth.z + (station.z - earth.z) * k,
    }
    expect(nearestInRange(beside, places.placed, null)).toBe('/experience')
    expect(nearestInRange(beside, places.placed, '/contact')).toBe('/experience')
  })

  test('beside the Moon is its mission', () => {
    const k = 3.4 / 2.25
    const beside = { x: earth.x + (moon.x - earth.x) * k, z: earth.z + (moon.z - earth.z) * k }
    expect(nearestInRange(beside, places.placed, null)).toBe(`/projects/${projects[0]!.slug}`)
  })
})

describe('createRangeTracker', () => {
  test('reports entering and leaving once each', () => {
    const track = createRangeTracker()
    expect(track({ x: 30, z: 0 }, placed, null)).toBeNull()
    expect(track({ x: 0.5, z: 0 }, placed, null)).toEqual({ entered: '/a' })
    expect(track({ x: 0.4, z: 0 }, placed, null)).toBeNull()
    expect(track({ x: 30, z: 0 }, placed, null)).toEqual({ left: '/a' })
    expect(track({ x: 31, z: 0 }, placed, null)).toBeNull()
  })

  test('moving straight from one range into another reports the new one', () => {
    const track = createRangeTracker()
    track({ x: 0, z: 0 }, placed, null)
    expect(track({ x: 6, z: 0 }, placed, null)).toEqual({ entered: '/b' })
  })

  test('seeded from the store, it reports leaving a range it started in', () => {
    const track = createRangeTracker('/a')
    expect(track({ x: 500, z: 500 }, placed, null)).toEqual({ left: '/a' })
  })
})
