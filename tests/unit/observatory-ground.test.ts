import { Color, PerspectiveCamera, type Object3D, type ShaderMaterial, type Mesh } from 'three'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { palette } from '../../tokens/generated/tokens.ts'
import { disposeMaterials } from '../../src/universe/materials/toon.ts'
import { createObservatory, type Observatory } from '../../src/universe/observatory/scene.ts'

// Feature 009, research R7: the hill and the observatory are the same at both ends of the turn, and
// everything behind them slides (FR-002, FR-003).
let camera: PerspectiveCamera
let scene: Observatory
const point = () => ({ x: 0, y: 0 })
const lens = () => {
  const out = point()
  scene.lensAt(camera, out)
  return out
}
const foot = () => {
  const out = point()
  scene.footAt(camera, out)
  return out
}
beforeEach(() => {
  camera = new PerspectiveCamera(40, 1.6, 0.1, 400)
  scene = createObservatory('high')
  scene.layout(camera, 1265, 800)
  camera.updateMatrixWorld()
})
afterEach(() => {
  scene.dispose()
  disposeMaterials()
})

describe('the observatory on the stage', () => {
  test('the telescope stands on the ridge at the right and points up to the left', () => {
    expect(foot().x / 1265).toBeCloseTo(0.86, 1)
    expect(foot().y).toBeGreaterThan(600)
    expect(foot().y).toBeLessThan(700)
    expect(lens().x).toBeLessThan(foot().x)
    expect(lens().y).toBeLessThan(foot().y)
  })

  test('the scrollbar goes: the picture is wider at its right edge and nothing moves', () => {
    const before = [lens(), foot()]
    scene.layout(camera, 1265, 800, 1, 1280)
    camera.updateMatrixWorld()
    ;[lens(), foot()].forEach((now, i) => {
      expect(now.x).toBeCloseTo(before[i]!.x, 3)
      expect(now.y).toBeCloseTo(before[i]!.y, 3)
    })
    scene.layout(camera, 1265, 800)
    expect(camera.view?.enabled).toBeFalsy()
    expect(lens().x).toBeCloseTo(before[0]!.x, 3)
  })
})

describe('the turn', () => {
  const hole = () => scene.blackHole.group
  test('the black hole slides out by the share of the stage, the hill stays, and it comes back', () => {
    const at = lens()
    const start = hole().position.x
    const across = () => {
      hole().updateWorldMatrix(true, false)
      return ((hole().position.clone().project(camera).x + 1) / 2) * 1265
    }
    const from = across()
    scene.slide(camera, 0.5, 1.3)
    expect(from - across()).toBeCloseTo(1265 / 2, 0)
    expect(lens()).toEqual(at)
    scene.slide(camera, 1.3, 1.3)
    expect(hole().visible).toBe(false)
    expect(lens()).toEqual(at)
    scene.slide(camera, 0, 1.3)
    expect(hole().visible).toBe(true)
    expect(hole().position.x).toBeCloseTo(start, 9)
  })

  test('looking up, the hill sinks by as many px as the horizon', () => {
    const before = foot()
    scene.sink(camera, 120)
    expect(foot().y - before.y).toBeCloseTo(120, -1)
    scene.sink(camera, 0)
    expect(foot().y).toBeCloseTo(before.y, 6)
  })
})

describe('pointed at', () => {
  const rims = () => {
    const found: ShaderMaterial[] = []
    scene.root.traverse((object: Object3D) => {
      const material = (object as Mesh).material as ShaderMaterial | undefined
      if (material?.uniforms?.rim) found.push(material)
    })
    return found.map((material) => (material.uniforms.rim!.value as Color).getHexString())
  }
  test('the building lights up and stays, the tube grows by at most 7 % from the dome', () => {
    const rest = { lens: lens(), foot: foot() }
    const sun = new Color(palette.sun).getHexString()
    expect(rims()).not.toContain(sun)
    scene.pointedAt(1, 800)
    expect(rims()).toContain(sun)
    const length = (a = lens(), b = foot()) => Math.hypot(a.x - b.x, a.y - b.y)
    expect(foot().x).toBeCloseTo(rest.foot.x, 6)
    expect(length() / length(rest.lens, rest.foot)).toBeGreaterThan(1.05)
    expect(length() / length(rest.lens, rest.foot)).toBeLessThan(1.09)
    // Still aimed where it was.
    const aim = (a: { x: number; y: number }) => Math.atan2(a.y - foot().y, a.x - foot().x)
    expect(aim(lens())).toBeCloseTo(aim(rest.lens), 2)
    scene.pointedAt(1, 1600)
    expect(lens().x).toBeCloseTo(rest.lens.x, 6)
    scene.pointedAt(0, 800)
    expect(lens().x).toBeCloseTo(rest.lens.x, 6)
    expect(rims()).not.toContain(sun)
  })
})
