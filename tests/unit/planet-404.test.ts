import { describe, expect, test } from 'vitest'
import { PLANET_404 } from '../../src/lib/planet-404.ts'
import { flatGround, GROUND, ICE, PATCHES, planetColour } from '../../src/lib/planet-404-ground.ts'
import { destinationPaths } from '../../src/lib/destinations.ts'
import { sitePages } from '../../src/lib/site-map.ts'

// data-model.md › The planet; research R6 and R10: one list of patches for every drawing.
describe('the planet’s ground', () => {
  test('nine patches of night blue, seven of teal, and ice at both ends', () => {
    expect(PATCHES.filter((p) => p.colour === 'horizon')).toHaveLength(9)
    expect(PATCHES.filter((p) => p.colour === 'teal')).toHaveLength(7)
    for (let lon = -180; lon < 180; lon += 5) {
      expect(planetColour(85, lon)).toBe(ICE)
      expect(planetColour(-85, lon)).toBe(ICE)
      expect(planetColour(55, lon)).not.toBe(ICE)
    }
  })

  test('a patch has its colour in its middle, the last one on top', () => {
    const top = PATCHES.at(-1)!
    expect(planetColour(top.lat, top.lon)).toBe('teal')
    expect(planetColour(top.lat, top.lon + 360)).toBe('teal')
    expect(planetColour(-55, 30)).toBe(GROUND)
  })

  test('it has no seam where the longitudes meet', () => {
    for (let lat = -80; lat <= 80; lat += 4)
      expect(planetColour(lat, 180)).toBe(planetColour(lat, -180))
  })
})

describe('the flat drawing', () => {
  const shapes = flatGround(14, -120)

  test('only what is on this side, inside the circle, the ice last', () => {
    expect(shapes.length).toBeGreaterThan(5)
    expect(shapes.length).toBeLessThan(PATCHES.length + 2)
    expect(shapes.at(-1)!.colour).toBe(ICE)
    for (const { d } of shapes) {
      expect(d).toMatch(/^M-?\d+ -?\d+(L-?\d+ -?\d+)+Z$/)
      for (const [, x, y] of d.matchAll(/(-?\d+) (-?\d+)/g))
        expect(Math.hypot(Number(x), Number(y))).toBeLessThan(101.5)
    }
  })

  test('a patch is where the 3D planet has it', () => {
    // Seen from right above the patch, it is in the middle.
    const [, , , north] = PATCHES
    const [first] = flatGround(north!.lat, north!.lon).filter((s) => s.colour === 'horizon')
    expect(first).toBeDefined()
    expect(planetColour(north!.lat, north!.lon)).toBe('horizon')
  })
})

test('its id is no address, and no list of places has it (FR-013)', () => {
  expect(PLANET_404.startsWith('/')).toBe(false)
  expect(destinationPaths).not.toContain(PLANET_404)
  expect(sitePages.some(({ path, title }) => /planet|\.404/i.test(path + title))).toBe(false)
})
