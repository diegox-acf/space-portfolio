import {
  LinearMipmapLinearFilter,
  MeshToonMaterial,
  NearestFilter,
  RepeatWrapping,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { palette } from '../../tokens/generated/tokens.ts'
import { disposeMaterials, toonRamp } from '../../src/universe/materials/toon.ts'
import { directionAt, paintedToon, paintGrid } from '../../src/universe/system/paint.ts'

// research R1, D-094: small tables of palette colours, painted in code.
afterEach(disposeMaterials)

const hexes = new Set(Object.values(palette))
const cell = (data: Uint8Array, i: number) =>
  `#${[0, 1, 2].map((k) => data[i * 4 + k]!.toString(16).padStart(2, '0')).join('')}`
const stripes = () =>
  paintGrid('stripes', 48, 30, (latitude, longitude) =>
    latitude > 60 ? 'paper' : longitude < 0 ? 'teal' : 'orange',
  )

describe('paintGrid', () => {
  test('holds only palette colours, opaque', () => {
    const { data } = stripes().image as { data: Uint8Array }
    expect(data).toHaveLength(48 * 30 * 4)
    for (let i = 0; i < 48 * 30; i++) {
      expect(hexes.has(cell(data, i) as never)).toBe(true)
      expect(data[i * 4 + 3]).toBe(255)
    }
  })

  test('is never bigger than 144 × 72', () => {
    expect(() => paintGrid('big', 145, 72, () => 'sun')).toThrow(/144 × 72/)
    expect(() => paintGrid('tall', 144, 73, () => 'sun')).toThrow(/144 × 72/)
    expect(() => paintGrid('fits', 144, 72, () => 'sun')).not.toThrow()
  })

  test('keeps hard cell edges up close, and goes around the sphere', () => {
    const grid = stripes()
    expect(grid.magFilter).toBe(NearestFilter)
    expect(grid.minFilter).toBe(LinearMipmapLinearFilter)
    expect(grid.wrapS).toBe(RepeatWrapping)
    expect(grid.colorSpace).toBe(SRGBColorSpace)
  })

  test('a cell lands on the sphere where its latitude and longitude are', () => {
    const sphere = new SphereGeometry(1, 36, 18)
    const { position, uv } = sphere.attributes
    const place = new Vector3()
    for (let i = 0; i < position!.count; i++) {
      const latitude = uv!.getY(i) * 180 - 90
      const longitude = uv!.getX(i) * 360 - 180
      if (Math.abs(latitude) > 89) continue
      place.fromBufferAttribute(position!, i)
      expect(place.distanceTo(directionAt(latitude, longitude))).toBeLessThan(1e-6)
    }
    sphere.dispose()
  })
})

describe('paintedToon', () => {
  test('is the shared toon look over a grid, one per key', () => {
    const material = paintedToon('stripes', stripes())
    expect(material).toBeInstanceOf(MeshToonMaterial)
    expect(material.map).toBe(stripes())
    expect(material.gradientMap).toBe(toonRamp())
    expect(paintedToon('stripes', stripes())).toBe(material)
  })

  test('the grid and its material are freed with the shared materials', () => {
    const grid = stripes()
    const material = paintedToon('stripes', grid)
    const freed = vi.fn()
    grid.addEventListener('dispose', freed)
    material.addEventListener('dispose', freed)
    disposeMaterials()
    expect(freed).toHaveBeenCalledTimes(2)
    expect(stripes()).not.toBe(grid)
  })
})
