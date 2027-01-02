import { PerspectiveCamera, Vector3 } from 'three'
import { expect, test } from 'vitest'
import { PLANET_404 } from '../../src/lib/planet-404.ts'
import type { Placed } from '../../src/universe/logic/range.ts'
import { createLabels, type Named } from '../../src/universe/system/labels.ts'

const named = (id: string): Named => ({ id, name: id, kind: 'planet', label: id, nearEarth: false })
const at = (id: string, x: number): Placed => ({
  id,
  x,
  y: 0,
  z: -10,
  radius: 1,
  reach: 3,
  landable: true,
  inside: 0,
})

// Feature 011: its name is added last, and its place is only given out there.
test("Planet 404's name goes as soon as its place isn't given any more", () => {
  const layer = document.createElement('div')
  const tags = createLabels(layer, [named('/about')], null)
  const camera = new PerspectiveCamera(50, 1.5, 0.1, 500)
  camera.updateMatrixWorld()
  const place = (placed: Placed[]) =>
    tags.place(camera, placed, { x: 0, z: 0 }, 900, 600, new Vector3(), null, null, null)
  const label = () => layer.querySelector<HTMLElement>(`[data-dest="${PLANET_404}"]`)!

  tags.add(named(PLANET_404))
  place([at('/about', -2), at(PLANET_404, 2)])
  expect(label().hidden).toBe(false)
  place([at('/about', -2)])
  expect(label().hidden).toBe(true)
  expect(layer.querySelector<HTMLElement>('[data-dest="/about"]')!.hidden).toBe(false)
})
