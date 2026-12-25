import { describe, expect, test } from 'vitest'
import { experiments, extras, projects, roles, stack } from '../../content/index.ts'
import { planAutopilot, stepAutopilot } from '../../src/universe/logic/autopilot.ts'
import { createPlaces, type Places } from '../../src/universe/logic/places.ts'
import { nearestInRange } from '../../src/universe/logic/range.ts'
import { buildScenery, buildWorld } from '../../src/universe/logic/world.ts'
import { BODIES } from '../../src/universe/system/bodies.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'

// FR-017: places crowd together around Earth, and the Moon can stand where the ship would stop.
const lists = { projects, experiments, extras, roles, stack }
const DATE = Date.UTC(2026, 11, 23, 12)

const bodiesNear = ({ bodies: { earth, moon } }: Places) => [
  { ...earth, radius: BODIES.earth.size },
  { ...moon, radius: BODIES.moon.size },
]

describe('arriving near Earth', () => {
  test('on any day, from any direction: never at the Moon or in Earth, with its own prompt', () => {
    const places = createPlaces(buildWorld(lists), buildScenery(lists), DATE)
    const near = places.placed.filter((p) =>
      ['/contact', '/stack', '/experience', `/projects/${projects[0]!.slug}`].includes(p.id),
    )
    expect(near).toHaveLength(4)
    const ship = { x: 0, z: 0, heading: 0 }
    // A month of days: the Moon goes all the way around.
    for (let day = 0; day < 30; day++) {
      const date = DATE + day * 864e5 * 1.01
      places.update(date, date)
      const bodies = bodiesNear(places)
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4
        const from = { x: bodies[0]!.x + Math.cos(a) * 20, z: bodies[0]!.z + Math.sin(a) * 20 }
        for (const target of near) {
          const run = planAutopilot(from, target, target.id, bodies)
          stepAutopilot(run, run.duration, (t) => t, target, ship)
          const where = `${target.id}, day ${day}, from ${k}`
          // The station can stand right beside the Moon: there the ship gets as clear as it can.
          const pad = target.id === '/experience' ? 0.3 : LAYOUT.bodyPad
          for (const body of bodies)
            if (Math.hypot(ship.x - body.x, ship.z - body.z) < body.radius + pad)
              expect.fail(`${where}: too close to a body`)
          if (nearestInRange(ship, places.placed, target.id, true) !== target.id)
            expect.fail(`${where}: another prompt`)
        }
      }
    }
  })
})
