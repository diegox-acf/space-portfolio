import { describe, expect, test } from 'vitest'
import { experiments, extras, projects, roles } from '../../content/index.ts'
import { destinations } from '../../src/lib/destinations.ts'
import { createFlight, stepFlight } from '../../src/universe/logic/flight.ts'
import { buildWorld } from '../../src/universe/logic/world.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'

// data-model.md › Destination; research R7.
const lists = { projects, experiments, extras, roles }
const world = buildWorld(lists)
const byId = (id: string) => world.find((d) => d.id === id)

describe('buildWorld', () => {
  test('one destination per entry of the destination list, same ids and order', () => {
    expect(world.map((d) => d.id)).toEqual(destinations.map((d) => d.id))
  })

  test('kinds follow the map', () => {
    expect(byId('/about')?.kind).toBe('sun')
    expect(byId('/stack')?.kind).toBe('ring')
    expect(byId('/experience')?.kind).toBe('station')
    expect(byId('/contact')?.kind).toBe('beacon')
    expect(byId('/now')?.kind).toBe('nebula')
    expect(byId('/dev/null')?.kind).toBe('blackHole')
    expect(world.filter((d) => d.kind === 'planet')).toHaveLength(projects.length)
    expect(world.filter((d) => d.kind === 'asteroid')).toHaveLength(experiments.length)
    expect(world.filter((d) => d.kind === 'probe')).toHaveLength(extras.length)
  })

  test('projects take the orbit slots newest closest, sized by scope', () => {
    const planets = world.filter((d) => d.kind === 'planet')
    expect(planets.map((d) => d.orbit)).toEqual(LAYOUT.planets.orbits.slice(0, planets.length))
    planets.forEach((planet, i) => {
      expect(planet.size).toBe(LAYOUT.planets.size[projects[i]!.scope])
      expect(planet.moons).toBe(projects[i]!.instruments.length)
    })
  })

  test('planets 1–3 sit inside the belt and 4–6 outside it', () => {
    const planets = world.filter((d) => d.kind === 'planet')
    planets.slice(0, 3).forEach((p) => expect(p.orbit).toBeLessThan(LAYOUT.belt.inner))
    planets.slice(3).forEach((p) => expect(p.orbit).toBeGreaterThan(LAYOUT.belt.outer))
  })

  test('the start layout is the same on every call (D-078)', () => {
    expect(buildWorld(lists).map((d) => d.angle0)).toEqual(world.map((d) => d.angle0))
  })

  test('the newest project is labelled "planet · newest"', () => {
    const planets = world.filter((d) => d.kind === 'planet')
    expect(planets[0]?.label).toBe('planet · newest')
    expect(planets[1]?.label).toBe('planet')
  })

  test('a project uses its palette colour, or its slot colour without one', () => {
    const planets = world.filter((d) => d.kind === 'planet')
    projects.forEach((p, i) => {
      expect(planets[i]?.colour).toBe(p.palette ?? LAYOUT.planets.colours[i])
    })
  })

  test('the station has one module per role', () => {
    expect(byId('/experience')?.parts).toBe(roles.length)
  })

  test('fewer projects, experiments or extras leave no empty slot and no extra destination', () => {
    const few = buildWorld({ projects: projects.slice(0, 2), experiments: [], extras: [], roles })
    expect(few.filter((d) => d.kind === 'planet').map((d) => d.orbit)).toEqual(
      LAYOUT.planets.orbits.slice(0, 2),
    )
    expect(few.some((d) => d.kind === 'asteroid' || d.kind === 'probe')).toBe(false)
  })

  test('Planet 404 is never a destination', () => {
    expect(world.some((d) => /404/.test(d.id) || /404/.test(d.name))).toBe(false)
  })

  test('everything sits inside the soft edge', () => {
    for (const d of world) expect(d.orbit).toBeLessThan(LAYOUT.edge)
  })
})

describe('reach (FR-017, SC-003)', () => {
  test('with boost, the farthest destination is under 10 s of flight from the sun', () => {
    const farthest = Math.max(...world.map((d) => d.orbit + d.size))
    // Fly straight out from the sun's edge at full thrust with boost, on the real flight model.
    const ship = createFlight(0, -LAYOUT.sun.radius - 1, 0)
    ship.input = { thrust: 1, turn: 0, boost: true }
    const dt = 1 / 60
    let time = 0
    while (Math.hypot(ship.x, ship.z) < farthest && time < 20) {
      stepFlight(ship, dt, [], false)
      time += dt
    }
    expect(Math.hypot(ship.x, ship.z)).toBeGreaterThanOrEqual(farthest)
    expect(time).toBeLessThanOrEqual(10)
  })
})
