import { describe, expect, test } from 'vitest'
import { experiments, extras, projects, roles, stack } from '../../content/index.ts'
import { destinations } from '../../src/lib/destinations.ts'
import { missions } from '../../src/lib/missions.ts'
import { createFlight, stepFlight } from '../../src/universe/logic/flight.ts'
import { heliocentric } from '../../src/sky/ephemeris.ts'
import { createPlaces } from '../../src/universe/logic/places.ts'
import { distanceFromSun } from '../../src/universe/logic/scale.ts'
import { startSpot } from '../../src/universe/logic/start.ts'
import { buildScenery, buildWorld } from '../../src/universe/logic/world.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'

// data-model.md › Destination and › Scenery; contracts/world.md › Where everything is.
const lists = { projects, experiments, extras, roles, stack }
const world = buildWorld(lists)
const byId = (id: string) => world.find((d) => d.id === id)!
const DATE = Date.UTC(2026, 11, 23, 12)
const DATES = [
  Date.UTC(2010, 5, 15),
  DATE,
  Date.UTC(2027, 6, 1),
  Date.UTC(2030, 0, 1),
  Date.UTC(2050, 0, 1),
]
const placesOn = (date: number) => createPlaces(world, buildScenery(lists), date)

describe('buildWorld', () => {
  test('one destination per entry of the destination list, same ids, order and groups', () => {
    expect(world.map((d) => [d.id, d.name, d.group])).toEqual(
      destinations.map((d) => [d.id, d.name, d.group]),
    )
  })

  test('kinds and labels follow the map (FR-006)', () => {
    expect([byId('/about').kind, byId('/about').label]).toEqual(['sun', 'the sun'])
    expect([byId('/contact').kind, byId('/contact').label]).toEqual(['earth', 'Earth · home'])
    expect([byId('/experience').kind, byId('/experience').label]).toEqual([
      'station',
      'space station · in Earth orbit',
    ])
    expect([byId('/stack').kind, byId('/stack').label]).toEqual([
      'satellites',
      'satellites around Earth',
    ])
    expect([byId('/now').kind, byId('/now').label]).toEqual(['comet', 'comet · passing through'])
    expect([byId('/dev/null').kind, byId('/dev/null').label]).toEqual([
      'black-hole',
      'black hole · far beyond the system',
    ])
    expect(world.find((d) => d.kind === 'asteroid')?.label).toBe('asteroid · main belt')
    expect(world.find((d) => d.kind === 'probe')?.label).toBe('probe · leaving the solar system')
  })

  test('projects are missions, each at its body, named by its kicker (FR-007)', () => {
    const expected = missions(projects)
    const found = world.filter((d) => d.kind === 'mission')
    expect(found.map((d) => [d.host, d.label])).toEqual(expected.map((m) => [m.body, m.kicker]))
    expect(found[0]!.host).toBe('moon')
  })

  test('one satellite per category that has tools, one module per role', () => {
    expect(byId('/stack').parts).toBe(new Set(stack.map((s) => s.category)).size)
    expect(byId('/experience').parts).toBe(roles.length)
    const one = buildWorld({ ...lists, stack: stack.filter((s) => s.category === 'data') })
    expect(one.find((d) => d.id === '/stack')?.parts).toBe(1)
  })

  test('reaches: the open-plane rule, and the smaller ones near Earth', () => {
    const venus = world.find((d) => d.host === 'venus')!
    expect(venus.reach).toBeCloseTo(venus.radius * 1.2 + 3.2, 6)
    expect(byId('/contact').reach).toBe(1.7)
    expect(byId('/experience').reach).toBe(0.9)
    expect(world.find((d) => d.host === 'moon')?.reach).toBe(1.2)
  })

  test('Planet 404 is never a destination', () => {
    expect(world.some((d) => /404/.test(d.id) || /404/.test(d.name))).toBe(false)
  })
})

describe('Planet 404 (feature 011, D-153, D-155)', () => {
  const { planet, placed, scenery } = placesOn(DATE)

  test('a place of its own, in none of the lists', () => {
    expect([...placed, ...scenery].some((d) => d.id === planet.id)).toBe(false)
    expect(planet).toMatchObject({ id: '.planet-404', radius: 1.5, landable: true, y: 0 })
    expect(planet.reach).toBeCloseTo(5, 1)
  })

  test('it stands still, 44° along the ecliptic, far past the edge (D-159)', () => {
    for (const date of DATES) {
      const { x, z } = placesOn(date).planet
      expect(Math.hypot(x, z)).toBeCloseTo(220)
      expect((Math.atan2(-z, x) * 180) / Math.PI).toBeCloseTo(44)
    }
    const { edgeHard } = LAYOUT
    expect(Math.hypot(planet.x, planet.z) - planet.radius - planet.reach).toBeGreaterThan(edgeHard)
    // Inside the far stars, which begin at 320.
    const { distance, edgeHard: around } = LAYOUT.planet404
    expect(distance + around).toBeLessThan(320)
  })

  test('the probe that heard the signal is the nearest one, wherever it is in the list', () => {
    const plain = extras.map(({ slug, title }) => ({ slug, title }))
    for (const heard of [0, 1, 3]) {
      const list = plain.map((e, i) => (i === heard ? { ...e, signal: true as const } : e))
      const probes = createPlaces(
        buildWorld({ ...lists, extras: list }),
        buildScenery(lists),
        DATE,
      ).placed.filter((d) => d.id.startsWith('/extras/'))
      const far = probes.map((d) => Math.hypot(d.x - planet.x, d.z - planet.z))
      expect(far.indexOf(Math.min(...far))).toBe(heard)
      // No two in one place.
      expect(new Set(probes.map((d) => d.x.toFixed(3))).size).toBe(probes.length)
    }
  })

  test('one extra alone, and the site’s own list, keep to the known places', () => {
    const one = buildWorld({ ...lists, extras: [{ slug: 'a', title: 'A', signal: true }] })
    expect(one.find((d) => d.kind === 'probe')!.slot).toBe(3)
    expect(world.filter((d) => d.kind === 'probe').map((d) => d.slot)).toEqual([0, 1, 2, 3])
  })
})

describe('buildScenery (FR-009)', () => {
  test('bodies without a mission have a note', () => {
    const scenery = buildScenery(lists)
    expect(scenery.map((s) => s.id)).toEqual(['uranus', 'neptune', 'pluto'])
    expect(scenery[0]).toEqual({ id: 'uranus', name: 'Uranus', note: 'Uranus: no mission yet.' })
  })

  test('Pluto says what it is (D-162)', () => {
    expect(buildScenery(lists).at(-1)).toEqual({
      id: 'pluto',
      name: 'Pluto · dwarf planet',
      note: 'Pluto, a dwarf planet: no mission yet.',
    })
  })

  test('fewer projects leave more scenery; no project leaves the Moon too', () => {
    expect(buildScenery({ ...lists, projects: [] }).map((s) => s.id)).toEqual([
      'moon',
      'venus',
      'mars',
      'mercury',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
      'pluto',
    ])
  })

  test('empty lists and more than eight projects never crash', () => {
    const many = Array.from({ length: 10 }, (_, i) => ({ ...projects[0]!, slug: `p-${i}` }))
    for (const some of [
      { projects: [], experiments: [], extras: [], roles: [], stack: [] },
      { ...lists, projects: many },
    ]) {
      const built = buildWorld(some)
      expect(() => createPlaces(built, buildScenery(some), DATE)).not.toThrow()
    }
    expect(
      buildWorld({ ...lists, projects: many }).filter((d) => d.kind === 'mission'),
    ).toHaveLength(8)
  })
})

describe('createPlaces', () => {
  const places = placesOn(DATE)
  const at = (id: string) => places.placed.find((p) => p.id === id)!

  test('planets stand at their real longitude and scaled distance', () => {
    const { longitude, distance } = heliocentric('mars', DATE)
    const { x, z } = places.bodies.mars
    expect(Math.hypot(x, z)).toBeCloseTo(distanceFromSun(distance), 6)
    expect(Math.atan2(-z, x)).toBeCloseTo(Math.atan2(Math.sin(longitude), Math.cos(longitude)), 6)
  })

  test('every destination is at its host', () => {
    expect(at('/about')).toMatchObject({ x: 0, y: 0, z: 0 })
    const earth = places.bodies.earth
    expect(at('/contact')).toMatchObject({ x: earth.x, z: earth.z })
    expect(at('/stack')).toMatchObject({ x: earth.x, z: earth.z })
    for (const d of world.filter((d) => d.kind === 'mission')) {
      const host = places.bodies[d.host as 'moon']
      expect(at(d.id)).toMatchObject({ x: host.x, z: host.z })
    }
  })

  test('the station and the Moon stay at their distance from Earth on any date', () => {
    for (const date of DATES) {
      const there = placesOn(date)
      const { earth, moon } = there.bodies
      const station = there.placed.find((p) => p.id === '/experience')!
      const from = (p: { x: number; y: number; z: number }) =>
        Math.hypot(p.x - earth.x, p.y - earth.y, p.z - earth.z)
      expect(from(station)).toBeCloseTo(LAYOUT.station.orbit, 6)
      expect(from(moon)).toBeCloseTo(LAYOUT.moon.orbit, 6)
    }
  })

  test('the station goes around the way Earth turns', () => {
    const there = placesOn(DATE)
    const angle = () => {
      const s = there.placed.find((p) => p.id === '/experience')!
      const e = there.bodies.earth
      return Math.atan2(-(s.z - e.z), s.x - e.x)
    }
    let turned = 0
    let before = angle()
    for (let i = 1; i <= 60; i++) {
      there.update(DATE, DATE + (i / 60) * 92.7 * 60e3)
      const now = angle()
      turned += Math.atan2(Math.sin(now - before), Math.cos(now - before))
      before = now
    }
    expect(turned).toBeCloseTo(Math.PI * 2, 3)
  })

  test('the comet’s path is the same on every visit (D-097)', () => {
    const [a, b] = DATES.map((d) => placesOn(d).placed.find((p) => p.id === '/now')!)
    expect([a!.x, a!.z]).toEqual([b!.x, b!.z])
  })

  test('everything but the black hole is inside the edge, on every date', () => {
    for (const date of DATES)
      for (const p of placesOn(date).placed)
        if (p.id !== '/dev/null') expect(Math.hypot(p.x, p.z)).toBeLessThan(LAYOUT.edge)
  })

  test('the black hole is 300 units out toward the centre of the galaxy', () => {
    const { x, y, z } = at('/dev/null')
    expect(Math.hypot(x, y, z)).toBeCloseTo(300, 4)
    expect(((Math.atan2(-z, x) * 180) / Math.PI + 360) % 360).toBeCloseTo(266.8, 4)
    expect((Math.asin(y / 300) * 180) / Math.PI).toBeCloseTo(-5.5, 4)
  })
})

describe('reach by hand (SC-002)', () => {
  test('with boost, the farthest destination is under 10 s from the start, on any date', () => {
    for (const date of DATES) {
      const { placed } = placesOn(date)
      const start = startSpot(placed)
      const farthest = Math.max(
        ...placed
          .filter((p) => p.id !== '/dev/null')
          .map((p) => Math.hypot(p.x - start.x, p.z - start.z) - p.radius - p.reach),
      )
      // Straight flight at full thrust with boost, on the real flight model; a turn adds under 1 s.
      const ship = createFlight(0, 0, 0)
      ship.input = { thrust: 1, turn: 0, boost: true, most: 1 }
      let time = 0
      let flown = 0
      while (flown < farthest && time < 20) {
        ship.x = 0
        ship.z = 0
        stepFlight(ship, 1 / 60, [], false)
        flown += Math.hypot(ship.x, ship.z)
        time += 1 / 60
      }
      expect(time).toBeLessThanOrEqual(9)
    }
  })
})
