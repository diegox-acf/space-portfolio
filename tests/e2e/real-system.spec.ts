import { projects } from '../../content/index.ts'
import type { PlanetId } from '../../src/universe/logic/ephemeris.ts'
import { buildScenery } from '../../src/universe/logic/world.ts'
import { DATES, HORIZONS, MOON } from '../fixtures/horizons.ts'
import {
  expectAirborne,
  flyPaused,
  foldAutopilot,
  labelCentre,
  landAt,
  stepUntilAttr,
} from './support/flight.ts'
import { expect, flightHud, test } from './support/universe.ts'

// Feature 004, US1: the real solar system on the visit's date (quickstart 1, 2, 5, 24). Earth's
// daylight and the directions of travel are checked on the scene itself in places.test.ts, and
// every tier's object and triangle counts in system-budget.test.ts.

/** The smallest angle between two directions, in degrees. */
const apart = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180)
/** Ecliptic longitude of a direction on the scene's plane, in degrees. */
const longitude = (x: number, z: number) => (Math.atan2(-z, x) * 180) / Math.PI
const note = (id: string) => buildScenery({ projects }).find((s) => s.id === id)!.note

for (const day of ['2026-12-23', '2010-06-15', '2050-01-01'] as const) {
  const date = Date.parse(`${day}T00:00:00Z`)
  test.describe(`on ${day}`, () => {
    test.use({ testDate: null }) // flyPaused sets the date

    test('the planets and the Moon are where NASA puts them (SC-001)', async ({ page, three }) => {
      // Reduced motion slows the clocks, so the seconds spent launching barely move anything.
      await flyPaused(page, { reduce: true, date })
      const k = DATES.indexOf(day)
      for (const id of Object.keys(HORIZONS) as PlanetId[]) {
        const at = (await three.transform(`body:${id}`))!
        // Mercury still moves 0.45° a second.
        const limit = id === 'mercury' ? 5 : 2
        expect(apart(longitude(at.x, at.z), HORIZONS[id][k]!), id).toBeLessThan(limit)
      }
      const earth = (await three.transform('body:earth'))!
      const moon = (await three.transform('body:moon'))!
      const east = longitude(moon.x - earth.x, moon.z - earth.z) - longitude(-earth.x, -earth.z)
      expect(apart(east, MOON[k]!), 'moon').toBeLessThan(12)
      // The comet's tail points away from the sun (FR-008).
      const { x, y, z, along } = (await three.transform('comet-tail'))!
      const cos =
        (x * along.x + y * along.y + z * along.z) /
        (Math.hypot(x, y, z) * Math.hypot(along.x, along.y, along.z))
      expect(cos).toBeGreaterThan(0.999)
    })
  })
}

// The second and third: days when Mars passes close to Earth (D-097).
for (const day of ['2026-12-23', '2027-02-20', '2031-05-08'] as const) {
  const date = Date.parse(`${day}T12:00:00Z`)
  test.describe(`starting on ${day}`, () => {
    test.use({ testDate: null }) // flyPaused sets the date

    test('the ship starts beside Earth, facing the sun, with nothing to land on (FR-010)', async ({
      page,
      three,
    }) => {
      await flyPaused(page, { date })
      const ship = (await three.transform('ship'))!
      const earth = (await three.transform('body:earth'))!
      const gap = Math.hypot(ship.x - earth.x, ship.z - earth.z)
      expect(gap).toBeGreaterThan(2)
      expect(gap).toBeLessThan(12)
      const toSun = Math.atan2(ship.x, ship.z)
      const off = ship.heading - toSun
      expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeLessThan(0.05)
      await expect(flightHud(page)).not.toHaveAttribute('data-in-range')
      await expect(page.locator('.land-prompt')).toHaveCount(0)
    })
  })
}

test('a dashed ring marks the newest mission until the first Land (FR-010)', async ({ page }) => {
  test.slow() // a flight and a landing stepped under software WebGL
  await flyPaused(page)
  const ring = page.locator('.flight-newest')
  await stepUntilAttr(page, 'data-journey', 'flying')
  await page.clock.runFor(200)
  await expect(ring).toBeVisible()
  await landAt(page, '/contact')
  await page.keyboard.press('Escape')
  await expectAirborne(page, '/contact')
  await page.clock.runFor(100)
  await expect(ring).toBeHidden()
})

test('a press on a place with no mission shows a note and flies nowhere (FR-009)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'none of them is in a phone’s narrow view at the start')
  test.slow() // three seconds of flight stepped under software WebGL
  await flyPaused(page)
  await foldAutopilot(page)
  // High chase looks down at the start: the far places are in view from chase.
  const camera = page.getByRole('button', { name: /^Camera: / })
  await camera.click()
  await camera.click()
  await page.clock.runFor(3000)
  const point = await labelCentre(page, 'pluto')
  await page.mouse.click(point.x, point.y)
  await page.clock.runFor(50)
  const text = note('pluto')
  await expect(page.locator('.camera-note')).toHaveText(text)
  await expect(page.locator('#announcer')).toHaveText(text)
  await expect(flightHud(page)).not.toHaveAttribute('data-target')
})

test('the label with the kind line is the one the land prompt names', async ({ page }) => {
  test.slow()
  await flyPaused(page)
  await landAt(page, '/contact')
  await page.keyboard.press('Escape')
  await expectAirborne(page, '/contact')
  await page.clock.runFor(200)
  await expect(page.locator('.flight-label[data-near]')).toHaveAttribute('data-dest', '/contact')
})

test('at the station the prompt stays while it goes around Earth (D-083)', async ({
  page,
  three,
}) => {
  test.slow() // half an orbit stepped under software WebGL
  await flyPaused(page)
  await landAt(page, '/experience')
  await page.keyboard.press('Escape')
  await expectAirborne(page, '/experience')
  const beside = async () => {
    const ship = (await three.transform('ship'))!
    const earth = (await three.transform('body:earth'))!
    return { x: ship.x - earth.x, z: ship.z - earth.z }
  }
  const before = await beside()
  await page.clock.runFor(20_000)
  await expect(flightHud(page)).toHaveAttribute('data-in-range', '/experience')
  const after = await beside()
  expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeLessThan(0.05)
})

test('under 100 draw calls and 150k triangles at the start, at Earth and at the satellites (SC-007)', async ({
  page,
  three,
}) => {
  test.slow() // two flights stepped under software WebGL
  await flyPaused(page)
  const check = async (where: string) => {
    const { calls, triangles } = await three.render()
    expect(calls, where).toBeGreaterThan(0)
    expect(calls, where).toBeLessThan(100)
    expect(triangles, where).toBeLessThan(150_000)
  }
  await check('start')
  for (const id of ['/contact', '/stack']) {
    await landAt(page, id)
    await page.clock.runFor(700)
    await check(`${id}, landed`)
    await page.keyboard.press('Escape')
    await expectAirborne(page, id)
    await check(id)
  }
})
