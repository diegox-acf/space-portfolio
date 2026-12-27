import { describe, expect, test } from 'vitest'
import {
  clearFor,
  createClearView,
  hideInTheWay,
  inTheWay,
  stepAside,
} from '../../src/universe/logic/aside.ts'
import type { Places } from '../../src/universe/logic/places.ts'
import { BODIES, type BodyId } from '../../src/universe/system/bodies.ts'

// data-model.md › In the way (feature 007, D-127, D-129).
/** The comet at (30, 0, 0), its trail along +X, about 9 long; the camera to its side. */
const at = { x: 30, y: 0, z: 0 }
const camera = { px: 27, py: 0, pz: 10, lx: 0, ly: 0, lz: 0 }
const view = createClearView()
clearFor(view, camera, at)
/** A point `t` of the way from the camera to the place `along` the trail. */
const between = (t: number, along: number) => [27 + (3 + along) * t, 0, 10 - 10 * t] as const

describe('what is in the way of the landed comet', () => {
  test('things in front of the rock, the trail’s middle and its end', () => {
    for (const along of [0, 1.5, 3, 4.5, 6])
      for (const t of [0.05, 0.3, 0.6, 0.9])
        expect(inTheWay(view, ...between(t, along), 0.2), `${along} at ${t}`).toBe(true)
  })

  test('what only touches the edge counts too, by its size', () => {
    const [x, y, z] = between(0.5, 3)
    expect(inTheWay(view, x, y + 1.2, z, 0.1)).toBe(false)
    expect(inTheWay(view, x, y + 1.2, z, 1.1)).toBe(true)
  })

  test('nothing beside it, behind it or behind the camera', () => {
    expect(inTheWay(view, ...between(0.5, -5), 0.2)).toBe(false)
    expect(inTheWay(view, ...between(0.5, 14), 0.2)).toBe(false)
    expect(inTheWay(view, ...between(1.2, 3), 0.2)).toBe(false)
    expect(inTheWay(view, ...between(-0.5, 3), 0.2)).toBe(false)
  })

  test('a planet counts with its rings', () => {
    const far = () => ({ x: 0, y: 900, z: 0 })
    const bodies = Object.fromEntries(
      Object.keys(BODIES).map((id) => [id, far()]),
    ) as unknown as Places['bodies']
    const [x, , z] = between(0.5, 0)
    Object.assign(bodies.saturn, { x, y: BODIES.saturn.size * 2, z })
    Object.assign(bodies.jupiter, { x, y: BODIES.jupiter.size * 2, z })
    const hidden = new Set<BodyId>()
    hideInTheWay(view, bodies, hidden)
    expect([...hidden]).toEqual(['saturn'])
  })

  test('nothing at all when no comet is landed on', () => {
    expect(inTheWay(createClearView(), ...between(0.5, 0), 5)).toBe(false)
  })

  test('it shrinks away and grows back in 0.3 s; under reduced motion at once', () => {
    expect(stepAside(1, true, 0.15, false)).toBeCloseTo(0.5)
    expect(stepAside(0.5, true, 0.3, false)).toBe(0)
    expect(stepAside(0, false, 0.15, false)).toBeCloseTo(0.5)
    expect(stepAside(0.5, false, 1, false)).toBe(1)
    expect(stepAside(0.5, true, 0, true)).toBe(0)
    expect(stepAside(0, false, 0, true)).toBe(1)
    // Time stands still behind a page that is loading: already gone when the picture opens.
    expect(stepAside(1, true, 0, false)).toBe(0)
  })
})
