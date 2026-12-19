import { Mesh, NearestFilter, PerspectiveCamera, Points, type Object3D } from 'three'
import { afterEach, describe, expect, test } from 'vitest'
import { disposeMaterials, toonRamp } from '../../src/universe/materials/toon.ts'
import { createObservatory } from '../../src/universe/observatory/scene.ts'

// quality.md budgets: < 150k triangles and < 100 draw calls per scene in view (r3f-scene skill).
// The factories return plain three objects, so they can be counted without WebGL.
function count(root: Object3D) {
  let triangles = 0
  let calls = 0
  root.traverse((object) => {
    if (object instanceof Mesh) {
      calls++
      const geometry = object.geometry
      triangles += (geometry.index ? geometry.index.count : geometry.attributes.position!.count) / 3
    } else if (object instanceof Points) calls++
  })
  return { triangles, calls }
}

afterEach(() => disposeMaterials())

describe('the Observatory stays inside the budget', () => {
  test.each([
    ['high', 1280, 800],
    ['medium', 1280, 800],
    ['low', 1280, 800],
    ['high', 412, 915],
    ['low', 412, 915],
  ] as const)('%s tier at %s × %s', (tier, width, height) => {
    const camera = new PerspectiveCamera(40, width / height, 0.1, 400)
    const scene = createObservatory(tier)
    scene.layout(camera, width, height)
    // The rock is hidden outside the return; count it as if it were showing.
    const { triangles, calls } = count(scene.root)
    expect(triangles).toBeLessThan(150_000)
    expect(calls).toBeLessThan(100)
    scene.dispose()
  })

  test('the low tier draws fewer stars than the high tier', () => {
    const camera = new PerspectiveCamera(40, 1.6, 0.1, 400)
    const stars = (tier: 'high' | 'low') => {
      const scene = createObservatory(tier)
      scene.layout(camera, 1280, 800)
      let points = 0
      scene.root.traverse((o) => {
        if (o instanceof Points) points += o.geometry.attributes.position!.count
      })
      scene.dispose()
      return points
    }
    expect(stars('low')).toBeLessThan(stars('high'))
  })

  test('a new layout replaces the old objects instead of adding to them', () => {
    const camera = new PerspectiveCamera(40, 1.6, 0.1, 400)
    const scene = createObservatory('high')
    scene.layout(camera, 1280, 800)
    const first = count(scene.root)
    scene.layout(camera, 1280, 800)
    expect(count(scene.root)).toEqual(first)
    scene.dispose()
  })
})

test('the toon ramp has three hard steps', () => {
  const ramp = toonRamp()
  expect(ramp.image.width).toBe(3)
  expect(ramp.minFilter).toBe(NearestFilter)
  expect(ramp.magFilter).toBe(NearestFilter)
})
