import { describe, expect, test } from 'vitest'
import { experiments, extras, projects, roles, stack } from '../../content/index.ts'
import { areaOf } from '../../src/state/area.ts'
import { BESIDE, EDGES, HOLE, WAY_OUT, offerAt, startIn } from '../../src/universe/logic/area.ts'
import { arrivalDistance } from '../../src/universe/logic/autopilot.ts'
import { createFlight, direction, stepFlight } from '../../src/universe/logic/flight.ts'
import { createPlaces } from '../../src/universe/logic/places.ts'
import { nearestInRange } from '../../src/universe/logic/range.ts'
import { buildScenery, buildWorld } from '../../src/universe/logic/world.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'

// Feature 006, data-model.md › Area geometry; FR-004 to FR-006, FR-017.
const V = LAYOUT.void
const lists = { projects, experiments, extras, roles, stack }
const { placed } = createPlaces(buildWorld(lists), buildScenery(lists), Date.UTC(2026, 11, 26))
const toward = Math.atan2(HOLE.z, HOLE.x)
/** A place `out` from the centre, `aside` radians from the hole's direction. */
const at = (out: number, aside = 0) => ({
  x: Math.cos(toward + aside) * out,
  z: Math.sin(toward + aside) * out,
})

test('only the black hole is in the other area', () => {
  expect(areaOf('/dev/null')).toBe('void')
  for (const id of ['/about', '/contact', '/projects/project-1', '/system'])
    expect(areaOf(id)).toBe('system')
})

describe('the ways out', () => {
  test('they lead toward the hole, and back toward the sun', () => {
    const far = direction(WAY_OUT.system)
    const flat = Math.hypot(HOLE.x, HOLE.z)
    expect(far.x).toBeCloseTo(HOLE.x / flat, 6)
    expect(far.z).toBeCloseTo(HOLE.z / flat, 6)
    const home = direction(WAY_OUT.void)
    expect(home.x).toBeCloseTo(-far.x, 6)
    expect(home.z).toBeCloseTo(-far.z, 6)
  })

  test('the ship arrives on the solar system’s side, facing the hole, with nothing near', () => {
    const start = startIn('void', placed)
    expect(Math.hypot(start.x, start.z)).toBeCloseTo(V.start.out, 6)
    // The sun is at −HOLE there.
    const sunward = -(start.x * HOLE.x + start.z * HOLE.z)
    expect(sunward / Math.hypot(HOLE.x, HOLE.z) / V.start.out).toBeGreaterThan(0.95)
    const { x, z } = direction(start.heading)
    expect(-(x * start.x + z * start.z) / V.start.out).toBeCloseTo(1, 6)
    expect(nearestInRange(start, [BESIDE], null)).toBeNull()
  })

  test('the solar system starts beside Earth, as ever (D-097)', () => {
    const earth = placed.find((p) => p.id === '/contact')!
    const start = startIn('system', placed)
    expect(Math.hypot(start.x - earth.x, start.z - earth.z)).toBeLessThan(8)
  })
})

describe('distances', () => {
  test('the prompt shows before the pull, and the autopilot rests between them', () => {
    const rest = arrivalDistance(BESIDE.radius)
    expect(rest).toBeCloseTo(29.2, 6)
    expect(rest).toBeGreaterThan(V.ring + 3)
    expect(BESIDE.radius + BESIDE.reach).toBeCloseTo(36, 6)
    expect(BESIDE.radius + BESIDE.reach).toBeGreaterThan(rest)
    expect(V.ring).toBeGreaterThan(V.disk)
    expect(V.start.out).toBeGreaterThan(36)
    expect(V.offer).toBeLessThan(EDGES.void.edge)
  })
})

describe('the edges (FR-006)', () => {
  test.each(['system', 'void'] as const)(
    '%s: boosting outward, the ship is turned back',
    (area) => {
      const { edgeHard } = EDGES[area]
      const flight = createFlight(edgeHard - 12, 0, -Math.PI / 2)
      flight.input.thrust = 1
      flight.input.boost = true
      let farthest = 0
      for (let i = 0; i < 60 * 8; i++) {
        stepFlight(flight, 1 / 60, [], false, EDGES[area])
        farthest = Math.max(farthest, Math.hypot(flight.x, flight.z))
      }
      expect(farthest).toBeGreaterThan(EDGES[area].edge - 4)
      expect(farthest).toBeLessThanOrEqual(edgeHard + 1e-6)
    },
  )
})

describe('the warp on offer', () => {
  test('near the solar system’s edge, on the hole’s side only', () => {
    expect(offerAt('system', at(93), null)).toBe('far')
    expect(offerAt('system', at(99, 0.55), null)).toBe('far')
    expect(offerAt('system', at(91), null)).toBeNull()
    expect(offerAt('system', at(99, 0.65), null)).toBeNull()
    expect(offerAt('system', at(99, Math.PI), null)).toBeNull()
  })

  test('near the edge of the hole’s surroundings, on every side', () => {
    for (const aside of [0, 1.5, 3, -1.5]) {
      expect(offerAt('void', at(63, aside), null)).toBe('home')
      expect(offerAt('void', at(61, aside), null)).toBeNull()
    }
  })

  test('once shown it stays for a few units more', () => {
    expect(offerAt('system', at(90), 'far')).toBe('far')
    expect(offerAt('system', at(88), 'far')).toBeNull()
    expect(offerAt('system', at(95, 0.62), 'far')).toBe('far')
    expect(offerAt('system', at(95, 0.62), null)).toBeNull()
    expect(offerAt('system', at(95, 0.64), 'far')).toBeNull()
    expect(offerAt('void', at(60), 'home')).toBe('home')
    expect(offerAt('void', at(58), 'home')).toBeNull()
  })

  test('no place stands where it shows: its own prompt never hides it', () => {
    for (let aside = -0.6; aside <= 0.6; aside += 0.05)
      for (const out of [93, 97, 100])
        expect(nearestInRange(at(out, aside), placed, null)).toBeNull()
  })
})
