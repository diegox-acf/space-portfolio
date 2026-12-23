import {
  InstancedMesh,
  LineSegments,
  Mesh,
  Points,
  type BufferGeometry,
  type Object3D,
} from 'three'
import { describe, expect, test } from 'vitest'
import { experiments, extras, projects, roles } from '../../content/index.ts'
import { buildWorld } from '../../src/universe/logic/world.ts'
import { buildSystemWorld } from '../../src/universe/system/assemble.ts'

// research R8: at most 70 objects in the whole System scene and under 150k triangles, per tier.
const destinations = buildWorld({ projects, experiments, extras, roles })

function count(root: Object3D) {
  let objects = 0
  let triangles = 0
  root.traverse((object) => {
    if (!(object instanceof Mesh || object instanceof Points || object instanceof LineSegments))
      return
    objects++
    if (!(object instanceof Mesh)) return
    const geometry = object.geometry as BufferGeometry
    const corners = geometry.index ? geometry.index.count : geometry.getAttribute('position').count
    triangles += (corners / 3) * (object instanceof InstancedMesh ? object.count : 1)
  })
  return { objects, triangles }
}

describe('the System scene budget', () => {
  for (const tier of ['high', 'medium', 'low'] as const) {
    test(`${tier}: at most 70 objects and under 150k triangles`, () => {
      const world = buildSystemWorld(destinations, tier)
      const { objects, triangles } = count(world.root)
      world.dispose()
      expect(objects).toBeLessThanOrEqual(70)
      expect(triangles).toBeLessThan(150_000)
    })
  }

  test('lower tiers draw fewer belt rocks, in place', () => {
    const world = buildSystemWorld(destinations, 'high')
    const high = count(world.root).triangles
    world.setTier('low')
    const low = count(world.root).triangles
    world.dispose()
    expect(low).toBeLessThan(high)
  })

  test('the ship is named for the browser tests', () => {
    const world = buildSystemWorld(destinations, 'medium')
    expect(world.root.getObjectByName('ship')).toBeDefined()
    world.dispose()
  })
})

describe('the start point (D-083)', () => {
  test('every flight starts outside every destination range', async () => {
    const { PerspectiveCamera } = await import('three')
    const { START } = await import('../../src/universe/system/runtime.ts')
    const { nearestInRange } = await import('../../src/universe/logic/range.ts')
    const world = buildSystemWorld(destinations, 'high')
    world.place(0, { dt: 0, time: 0, reduced: false, camera: new PerspectiveCamera() }, START)
    expect(nearestInRange(START, world.placed, null)).toBeNull()
    world.dispose()
  })
})
