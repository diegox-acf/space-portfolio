import { describe, expect, test } from 'vitest'
import { experiments, extras, projects, roles, stack } from '../../content/index.ts'
import { keepPace, planAutopilot, stepAutopilot } from '../../src/universe/logic/autopilot.ts'
import { createPlaces } from '../../src/universe/logic/places.ts'
import { nearestInRange } from '../../src/universe/logic/range.ts'
import { buildScenery, buildWorld } from '../../src/universe/logic/world.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'

// D-083, FR-017: after an arrival the prompt stays, untouched, for a whole orbit and more.
const lists = { projects, experiments, extras, roles, stack }
const DATE = Date.UTC(2026, 11, 23, 12)

describe('keepPace', () => {
  test.each([0, 1, 2, 3, 4, 5])(
    'at the station, arriving from side %d: never through Earth, never out of range',
    (side) => {
      const places = createPlaces(buildWorld(lists), buildScenery(lists), DATE)
      const { earth } = places.bodies
      const station = places.placed.find((p) => p.id === '/experience')!
      const start = Date.UTC(2026, 11, 23, 12, side * 15)
      places.update(start, start)
      const from = { x: earth.x + Math.cos(side) * 20, z: earth.z + Math.sin(side) * 20 }
      const run = planAutopilot(from, station, station.id, { ...earth, radius: 1 })
      const ship = { x: 0, z: 0, heading: 0 }
      stepAutopilot(run, run.duration, (t) => t, station, ship)
      ship.heading = Math.atan2(ship.x - station.x, ship.z - station.z)
      const gap = Math.hypot(ship.x - station.x, ship.z - station.z)

      const was = { x: station.x, z: station.z, hostX: earth.x, hostZ: earth.z }
      // Two orbits of the local clock, at 60 frames a second.
      for (let i = 1; i <= 4800; i++) {
        places.update(start + i * 1e6, start + (i / 2400) * 92.7 * 60e3)
        keepPace(ship, was, station, earth)
        Object.assign(was, { x: station.x, z: station.z, hostX: earth.x, hostZ: earth.z })
        const clear = Math.hypot(ship.x - earth.x, ship.z - earth.z)
        if (clear <= 1 + LAYOUT.bodyPad) expect.fail(`frame ${i}: ${clear} from Earth`)
        if (nearestInRange(ship, places.placed, station.id, true) !== station.id)
          expect.fail(`frame ${i}: the prompt changed`)
      }
      expect(Math.hypot(ship.x - station.x, ship.z - station.z)).toBeCloseTo(gap, 6)
      // Still facing it.
      const toward = Math.atan2(ship.x - station.x, ship.z - station.z)
      expect(Math.cos(ship.heading - toward)).toBeCloseTo(1, 6)
    },
  )

  test('beside a planet the ship moves along without turning', () => {
    const ship = { x: 3, z: 0, heading: 1 }
    keepPace(ship, { x: 0, z: 0, hostX: 0, hostZ: 0 }, { x: 2, z: 5 })
    expect(ship).toEqual({ x: 5, z: 5, heading: 1 })
  })
})
