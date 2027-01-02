import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import {
  besideTheHole,
  expectAirborne,
  expectLanded,
  flyPaused,
  foldAutopilot,
  landAt,
  pickInAutopilot,
  stepUntilAttr,
} from './support/flight.ts'
import { choose, menu } from './support/menu.ts'
import { knob } from './support/touch.ts'
import { expect, flightHud, test } from './support/universe.ts'

// Feature 013, US2: a phone flies with two thumbs (quickstart 5 to 8; contracts/flying.md). The rules
// of the knob itself are in tests/unit/knob.test.ts.
test.skip(({ isMobile }) => !isMobile, 'a phone')
test.describe.configure({ timeout: 120_000 })

const DEGREE = Math.PI / 180
const fold = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))
const boost = (page: Page) => page.getByRole('button', { name: 'Boost' })
const face = (page: Page) => page.locator('.joystick')
const middle = async (page: Page, selector: string, id: number) => {
  const box = (await page.locator(selector).boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, id }
}
const apart = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z)

test('from above the ship turns to where the knob points and flies there; let go, it coasts (SC-003, FL5)', async ({
  page,
  three,
  touch,
}) => {
  await flyPaused(page)
  await choose(page, 'Camera')
  await expect(flightHud(page)).toHaveAttribute('data-camera', 'top')
  const ship = async () => (await three.transform('ship'))!
  // A press alone, without dragging (FR-016): right, down and to the left, up.
  for (const way of [90, 225, 0]) {
    await touch.start([await knob(page, Math.sin(way * DEGREE), -Math.cos(way * DEGREE))])
    await expect(face(page)).toHaveAttribute('data-held', '')
    await page.clock.runFor(2000)
    const { heading } = await ship()
    expect(Math.abs(fold(heading + way * DEGREE)), `${way}°`).toBeLessThan(15 * DEGREE)
    await touch.end()
    await expect(face(page)).not.toHaveAttribute('data-held')
  }
  const from = await ship()
  await page.clock.runFor(300)
  const on = await ship()
  expect(apart(from, on)).toBeGreaterThan(0.5)
  await page.clock.runFor(6000)
  const slow = await ship()
  await page.clock.runFor(300)
  expect(apart(slow, await ship())).toBeLessThan(apart(from, on) * 0.1)
})

test('behind the ship: up is straight ahead, a side turns to that side, and a little is slow (FL3, FL4)', async ({
  page,
  three,
  touch,
}) => {
  await flyPaused(page)
  const ship = async () => (await three.transform('ship'))!
  for (const view of ['high', 'top', 'chase']) {
    await expect(flightHud(page)).toHaveAttribute('data-camera', view)
    if (view !== 'top') {
      const start = await ship()
      await touch.start([await knob(page, 1, 0)])
      await page.clock.runFor(700)
      const right = await ship()
      expect(fold(right.heading - start.heading), view).toBeLessThan(-0.3)
      // Dragged up, outside the ring.
      await touch.move([await knob(page, 0, -4)])
      await page.clock.runFor(1500)
      const before = await ship()
      await page.clock.runFor(500)
      const after = await ship()
      expect(Math.abs(fold(after.heading - before.heading)), view).toBeLessThan(0.1)
      await touch.move([await knob(page, 0, -0.3)])
      await page.clock.runFor(2000)
      const slowly = await ship()
      await page.clock.runFor(500)
      expect(apart(slowly, await ship()), view).toBeLessThan(apart(before, after) * 0.5)
      await touch.end()
    }
    if (view !== 'chase') await choose(page, 'Camera')
  }
})

test('Boost alone flies straight ahead (FL9); knob and Land at the same time land (FL8)', async ({
  page,
  three,
  touch,
}) => {
  await flyPaused(page)
  await landAt(page, '/about')
  await page.getByRole('button', { name: 'Take off' }).tap()
  await expectAirborne(page, '/about')
  const land = page.getByRole('button', { name: 'Land' })
  await expect(land).toHaveAccessibleDescription('About')
  await touch.start([{ ...(await knob(page, 0, -0.3)), id: 0 }])
  await page.clock.runFor(100)
  await touch.start([{ ...(await knob(page, 0, -0.3)), id: 0 }, await middle(page, '.land', 1)])
  await touch.end()
  await expectLanded(page, '/about')
  await page.getByRole('button', { name: 'Take off' }).tap()
  await expectAirborne(page, '/about')

  const before = (await three.transform('ship'))!
  await touch.start([await middle(page, '.boost', 0)])
  await expect(boost(page)).toHaveAttribute('aria-pressed', 'true')
  await page.clock.runFor(1000)
  const after = (await three.transform('ship'))!
  await touch.end()
  await expect(boost(page)).toHaveAttribute('aria-pressed', 'false')
  expect(apart(before, after)).toBeGreaterThan(2)
  expect(Math.abs(fold(after.heading - before.heading))).toBeLessThan(0.05)
})

test('opening the menu lets go of both, and the fingers have to be lifted first (FL13)', async ({
  page,
  three,
  touch,
}) => {
  await flyPaused(page)
  const fingers = async () => [
    { ...(await knob(page, 0, -1)), id: 0 },
    await middle(page, '.boost', 1),
  ]
  await touch.start(await fingers())
  await page.clock.runFor(300)
  // By a third finger, or the keyboard: the other two stay down.
  await page.locator('.menu-button').evaluate((button) => (button as HTMLElement).click())
  await expect(menu(page)).toBeVisible()
  await expect(face(page)).not.toHaveAttribute('data-held')
  await expect(boost(page)).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Escape')
  await expect(menu(page)).toHaveCount(0)
  await page.clock.runFor(8000)
  const rest = (await three.transform('ship'))!
  await touch.move([{ ...(await knob(page, 1, 0)), id: 0 }, await middle(page, '.boost', 1)])
  await page.clock.runFor(500)
  expect(apart(rest, (await three.transform('ship'))!)).toBeLessThan(0.1)
  await touch.end()
  await touch.start(await fingers())
  await page.clock.runFor(500)
  expect(apart(rest, (await three.transform('ship'))!)).toBeGreaterThan(1)
  await touch.end()
})

test('the first flight: the list stays closed, and the hint goes at the first touch of a control (FL15)', async ({
  page,
  touch,
}) => {
  await flyPaused(page)
  const hint = page.locator('.flight-hint')
  await expect(flightHud(page)).toHaveAttribute('data-autopilot', 'closed')
  await expect(hint).toHaveText('Steer with the joystick, or tap Autopilot')
  await page.clock.runFor(100)
  await expect(page.locator('#announcer')).toHaveText(
    'Solar system. Steer with the joystick, or tap Autopilot.',
  )
  // Not at a tap on the sky.
  await touch.tap({ x: 200, y: 400 })
  await expect(hint).toBeVisible()
  await touch.start([await knob(page, 0, 0)])
  await expect(hint).toHaveCount(0)
  await touch.end()
})

test('nothing lies over anything, upright and sideways (contracts/flying.md › Places on the screen)', async ({
  page,
}) => {
  /** What shows of these, with its box; every two of them apart, and all of them on the screen. */
  const expectApart = async (where: string, parts: string[]) => {
    const boxes = await page.locator('.flight-hud').evaluate(
      (hud, selectors) =>
        selectors.flatMap((name) =>
          [...hud.querySelectorAll(name)]
            .filter((one) => one.checkVisibility({ visibilityProperty: true }))
            .map((one) => {
              const { left, top, right, bottom } = one.getBoundingClientRect()
              return { name, left, top, right, bottom }
            }),
        ),
      parts,
    )
    const { width, height } = page.viewportSize()!
    for (const [i, a] of boxes.entries()) {
      expect(a.left, `${a.name}, ${where}`).toBeGreaterThanOrEqual(0)
      expect(a.top, `${a.name}, ${where}`).toBeGreaterThanOrEqual(0)
      expect(a.right, `${a.name}, ${where}`).toBeLessThanOrEqual(width)
      expect(a.bottom, `${a.name}, ${where}`).toBeLessThanOrEqual(height)
      for (const b of boxes.slice(i + 1))
        expect(
          a.left >= b.right || b.left >= a.right || a.top >= b.bottom || b.top >= a.bottom,
          `${a.name} and ${b.name}, ${where}`,
        ).toBe(true)
    }
    return boxes.map(({ name }) => name)
  }
  const SIZES = [
    [320, 568],
    [360, 640],
    [412, 839],
    [568, 320],
  ] as const
  const BAR = '.flight-bar > button'
  const ALWAYS = [BAR, '.joystick', '.boost', '.land', '.land-prompt', '.camera-note']
  const size = async ([width, height]: (typeof SIZES)[number]) => {
    await page.setViewportSize({ width, height })
    await page.clock.runFor(200)
    return `${width} × ${height}`
  }

  await flyPaused(page)
  for (const one of SIZES) {
    const where = await size(one)
    const seen = await expectApart(where, [...ALWAYS, '.flight-hint'])
    for (const name of ['.joystick', '.boost', '.flight-hint']) expect(seen).toContain(name)
  }
  await foldAutopilot(page)
  // The place with the longest name.
  await pickInAutopilot(page, '/dev/null')
  await expectLanded(page, '/dev/null')
  await page.getByRole('button', { name: 'Take off' }).tap()
  await expectAirborne(page, '/dev/null')
  for (const one of SIZES) {
    const where = await size(one)
    await choose(page, 'Camera')
    const seen = await expectApart(where, ALWAYS)
    for (const name of ['.land', '.land-prompt', '.camera-note']) expect(seen).toContain(name)
  }
  await page.clock.resume()
  const { violations } = await new AxeBuilder({ page }).include('.flight-hud').analyze()
  expect(violations).toEqual([])
})

test('Boost stays in sight during a fall, and Land goes (FL11)', async ({ page, touch }) => {
  await besideTheHole(page)
  await touch.start([await knob(page, 0, -1)])
  await stepUntilAttr(page, 'data-falling', '')
  await expect(boost(page)).toBeVisible()
  await expect(page.locator('.land')).toHaveCount(0)
  await expect(page.locator('.void-warning')).toBeInViewport({ ratio: 1 })
  await touch.end()
})

test('reduced motion: the knob is back at once', async ({ page }) => {
  await flyPaused(page, { reduce: true })
  await expect(page.locator('.knob')).not.toHaveCSS('transition-property', /translate/)
})
