import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { motion } from '../../tokens/generated/tokens.ts'
import {
  docked,
  expectLook,
  expectOnTop,
  lookNow,
  nose,
  stamps,
  undocked,
  waitForCursor,
} from './support/cursor.ts'
import {
  expectAirborne,
  flyPaused,
  foldAutopilot,
  labelCentre,
  landAt,
  pickInAutopilot,
  stepUntilAttr,
} from './support/flight.ts'
import { useWideFonts } from './support/fonts.ts'
import { open, opener, terminal } from './support/terminal.ts'
import { expect, flightHud, flyIn, test, waitForUniverse } from './support/universe.ts'

// Feature 008, US3: the pointer in space, near the black holes, and Settings (quickstart 15 to 22).
const settings = (page: Page) => page.getByRole('button', { name: 'Settings', exact: true })
const panel = (page: Page) => page.getByRole('region', { name: 'Settings' })
const shipSwitch = (page: Page) => panel(page).getByRole('switch', { name: 'Ship cursor' })

/** Everything that stands for the mouse right now, read from what is drawn: exactly one (SC-002). */
const pointers = (page: Page) =>
  page.evaluate(() => {
    const drawn = (selector: string) => {
      const element = document.querySelector(selector)
      return (
        element !== null &&
        getComputedStyle(element).visibility === 'visible' &&
        element.getClientRects().length > 0
      )
    }
    const own = getComputedStyle(document.querySelector('#flight-area') ?? document.body).cursor
    return [
      own !== 'none' && 'system',
      drawn('.cursor-ship') && 'rocket',
      drawn('.cursor-mark') && 'mark',
      drawn('.reticle') && 'reticle',
    ].filter(Boolean)
  })
const expectOnly = (page: Page, one: string) => expect.poll(() => pointers(page)).toEqual([one])

/** A place on the sky with nothing under it, below the bar. */
async function emptySky(page: Page) {
  const { width, height } = page.viewportSize()!
  for (const [x, y] of [
    [0.04, 0.95],
    [0.96, 0.95],
    [0.04, 0.3],
    [0.5, 0.97],
    [0.3, 0.9],
  ] as const) {
    const at = { x: Math.round(width * x), y: Math.round(height * y) }
    await page.mouse.move(at.x, at.y)
    await page.clock.runFor(100)
    if ((await page.locator('.reticle').count()) === 0) return at
  }
  throw new Error('No empty sky')
}

/** How much longer and thinner the rocket is drawn. */
const stretch = (page: Page) =>
  page.evaluate(() => {
    const { a, b, c, d } = new DOMMatrix(
      getComputedStyle(document.querySelector('.cursor-ship')!).transform,
    )
    return {
      long: Math.hypot(a, b),
      wide: Math.hypot(c, d),
      angle: (Math.atan2(b, a) * 180) / Math.PI,
    }
  })
const apart = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180)

test.describe('with a mouse', () => {
  test.skip(({ isMobile }) => isMobile, 'a phone has no pointer')

  test('in the hero it turns to the black hole and stretches; the nose stays (quickstart 15)', async ({
    page,
  }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await waitForCursor(page)
    const hole = await page.evaluate(() => {
      const box = document.querySelector('canvas[data-engine]')!.getBoundingClientRect()
      return { left: box.left, top: box.top, width: box.width, height: box.height }
    })
    const { LAYOUT } = await import('../../src/universe/observatory/layout.ts')
    const [x, y] = LAYOUT.laptop.blackHole
    const at = { x: hole.left + x * hole.width, y: hole.top + y * hole.height }
    const reach = motion.pull.zone.laptop * hole.width
    let before = 1
    for (const share of [0.75, 0.4, 0.05]) {
      const mouse = { x: Math.round(at.x), y: Math.round(at.y + share * reach) }
      await page.mouse.move(mouse.x, mouse.y, { steps: 4 })
      await expectLook(page, 'rocket')
      if (await docked(page)) continue
      await expect
        .poll(async () => (await stretch(page)).long)
        .toBeGreaterThan(1 + motion.cursor.pull.long * (1 - share) - 0.06)
      // It turns and stretches together, but the last degrees can come a few frames later.
      const toward = (Math.atan2(at.y - mouse.y, at.x - mouse.x) * 180) / Math.PI
      await expect.poll(async () => apart((await stretch(page)).angle, toward)).toBeLessThan(3)
      const now = await stretch(page)
      expect(now.long).toBeGreaterThan(before)
      expect(now.wide).toBeLessThan(1)
      const tip = await nose(page)
      expect(Math.hypot(tip.x - mouse.x, tip.y - mouse.y)).toBeLessThan(1)
      before = now.long
    }
    expect(before).toBeGreaterThan(1.5)
    // Over a control it docks: no pull (FR-013).
    await page.getByRole('button', { name: /Launch/ }).hover()
    await expect.poll(() => docked(page)).toBe(true)
    await expect.poll(async () => (await stretch(page)).long).toBeLessThan(1.02)
  })

  for (const zoom of [2, 4])
    test(`stretched at ${zoom * 100} % zoom the nose is still on the mouse (SC-001)`, async ({
      page,
    }) => {
      test.slow() // the hero at more dots per pixel under software WebGL
      // A zoomed page is a smaller window with more dots per pixel.
      const [width, height] = [1280 / zoom, 800 / zoom]
      await page.setViewportSize({ width, height })
      const session = await page.context().newCDPSession(page)
      await session.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: zoom,
        mobile: false,
      })
      await page.goto('/')
      await waitForUniverse(page, 'ready')
      await waitForCursor(page)
      let stretched = 0
      for (let i = 0; i < 24; i++) {
        const mouse = {
          x: Math.round(width * (0.2 + 0.12 * (i % 6))) + 0.5,
          y: Math.round(height * (0.2 + 0.12 * Math.floor(i / 6))) + 0.5,
        }
        await page.mouse.move(mouse.x, mouse.y, { steps: 2 })
        if ((await lookNow(page)) !== 'rocket') continue
        await page.waitForTimeout(250)
        if ((await stretch(page)).long < 1.2) continue
        stretched++
        const tip = await nose(page)
        expect(Math.abs(tip.x - mouse.x), `x at place ${i}`).toBeLessThan(1)
        expect(Math.abs(tip.y - mouse.y), `y at place ${i}`).toBeLessThan(1)
      }
      expect(stretched).toBeGreaterThan(2)
    })

  test('one pointer over the sky, a place, the bar, its gaps, the menu and the terminal (16, 17, 20)', async ({
    page,
  }) => {
    test.slow() // many frames stepped under software WebGL
    await flyPaused(page)
    await waitForCursor(page)
    await foldAutopilot(page)
    const sky = await emptySky(page)
    await expectOnly(page, 'mark')

    // Holding to steer: still the mark, also over the bar, and no stamp.
    // The click that folded the autopilot left its own.
    await expect.poll(() => stamps(page)).toBe(0)
    await page.mouse.down()
    // At once: a stamp grows and goes in real time.
    expect(await stamps(page)).toBe(0)
    await page.clock.runFor(400)
    await expectOnly(page, 'mark')
    await page.mouse.move(sky.x + 40, sky.y - 40, { steps: 3 })
    await expectOnly(page, 'mark')
    await page.mouse.up()
    await page.clock.runFor(200)

    const at = await labelCentre(page, '/contact')
    await page.mouse.move(at.x, at.y)
    await page.clock.runFor(200)
    await expect(flightHud(page)).toHaveAttribute('data-hover', /./)
    await expectOnly(page, 'reticle')

    await settings(page).hover()
    await page.clock.runFor(100)
    await expectOnly(page, 'rocket')
    expect(await docked(page)).toBe(true)
    const [camera, button] = await Promise.all([
      page.getByRole('button', { name: /^Camera: / }).boundingBox(),
      page.getByRole('button', { name: 'Autopilot', exact: true }).boundingBox(),
    ])
    const middle = button!.y + button!.height / 2
    await page.mouse.move((button!.x + button!.width + camera!.x) / 2, middle)
    await expectOnly(page, 'rocket')
    expect(await docked(page)).toBe(false)
    // The wide space before Autopilot is sky.
    await page.mouse.move(button!.x - 150, middle)
    await page.clock.runFor(100)
    await expectLook(page, (await page.locator('.reticle').count()) ? 'none' : 'mark')

    await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
    const menu = await undocked(page, page.locator('.autopilot'))
    expect(menu.missed).toEqual([])
    expect(menu.seen).toBeGreaterThan(5)
    await expectOnly(page, 'rocket')
    await foldAutopilot(page)

    await open(page)
    const glass = (await terminal(page).boundingBox())!
    await page.mouse.move(glass.x + glass.width / 2, glass.y + glass.height / 3)
    await expectLook(page, 'rocket')
  })

  for (const view of ['top', 'chase', 'high'] as const)
    test(`landing and taking off change it once each way, ${view} camera (18)`, async ({
      page,
    }) => {
      test.slow() // a landing under software WebGL
      await page.addInitScript((camera) => localStorage.setItem('sp:camera', camera), view)
      await flyPaused(page)
      await waitForCursor(page)
      await foldAutopilot(page)
      await page.evaluate(() => {
        const seen: string[] = []
        Object.assign(window, { __looks: seen })
        new MutationObserver(() =>
          seen.push(document.documentElement.dataset.cursor ?? 'system'),
        ).observe(document.documentElement, { attributes: true, attributeFilter: ['data-cursor'] })
      })
      const looks = () =>
        page.evaluate(() => (window as unknown as { __looks: string[] }).__looks.splice(0))
      await pickInAutopilot(page, '/contact')
      const { height } = page.viewportSize()!
      await page.mouse.move(12, height - 12)
      await expectLook(page, 'mark')
      await looks()
      await stepUntilAttr(page, 'data-journey', 'landed')
      await expectOnly(page, 'rocket')
      expect(await looks()).toEqual(['rocket'])
      // The card has opened out of its place.
      await page.clock.runFor(1500)
      const card = await undocked(page, page.getByRole('dialog'))
      expect(card.missed).toEqual([])
      expect(card.seen).toBeGreaterThan(2)
      // Above the open card too (quickstart 20, FR-016).
      const title = (await page.locator('#land-title').boundingBox())!
      const at = { x: Math.round(title.x + 8), y: Math.round(title.y + title.height / 2) }
      await page.mouse.move(at.x, at.y)
      await page.clock.runFor(1000)
      await expectOnTop(page, at)
      await page.mouse.move(12, height - 12)
      await looks()
      await page.keyboard.press('Escape')
      await expectAirborne(page, '/contact')
      await expectOnly(page, 'mark')
      expect(await looks()).toEqual(['mark'])
      // The land prompt lets the mouse through beside its button, and still has the rocket (FR-014).
      await page.clock.runFor(800)
      const name = (await page.locator('#land-name').boundingBox())!
      await page.mouse.move(name.x + 4, name.y + name.height / 2)
      await expectOnly(page, 'rocket')
    })

  test('beside the open black hole card it stretches, over the card it does not (19)', async ({
    page,
  }) => {
    test.slow() // a trip and a landing under software WebGL
    await flyPaused(page)
    await waitForCursor(page)
    await landAt(page, '/dev/null')
    // The card has opened out of its place.
    await page.clock.runFor(1500)
    const card = (await page.getByRole('dialog').boundingBox())!
    const beside = { x: Math.round(card.x / 2), y: Math.round(card.y + card.height / 2) }
    await page.mouse.move(beside.x, beside.y, { steps: 3 })
    await page.clock.runFor(1000)
    await expectOnly(page, 'rocket')
    expect((await stretch(page)).long).toBeGreaterThan(1.3)
    const tip = await nose(page)
    expect(Math.hypot(tip.x - beside.x, tip.y - beside.y)).toBeLessThan(1)
    await page.getByRole('dialog').getByRole('heading', { level: 2 }).hover()
    await page.clock.runFor(1000)
    expect((await stretch(page)).long).toBeLessThan(1.02)
  })

  test('Settings by keyboard and by mouse, also with a card open (21)', async ({ page }) => {
    test.slow() // a landing under software WebGL
    await flyPaused(page)
    await waitForCursor(page)
    await foldAutopilot(page)
    await settings(page).focus()
    await page.keyboard.press('Enter')
    await expect(shipSwitch(page)).toBeFocused()
    await emptySky(page)
    await expectLook(page, 'mark')
    // Off at once, without closing anything; on again by the keyboard.
    await page.keyboard.press('Space')
    await expect(page.locator('.ship-cursor')).toHaveCount(0)
    expect(await lookNow(page)).toBe('system')
    await page.keyboard.press('Space')
    // It waits for a paint, which comes in real time, and then for the page to be idle.
    await expect
      .poll(async () => {
        await page.clock.runFor(100)
        return page.locator('.ship-cursor').count()
      })
      .toBe(1)
    await emptySky(page)
    await expectLook(page, 'mark')
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(page.locator('#flight-area')).toBeFocused()

    await landAt(page, '/contact')
    await expect(page.locator('#land-title')).toBeFocused()
    await settings(page).click()
    await expect(panel(page)).toBeVisible()
    // Above the card: what the mouse finds there is the panel.
    const calm = panel(page).getByRole('switch', { name: 'Always reduce motion' })
    await expect(calm).not.toBeChecked()
    await calm.click()
    await expect(calm).toBeChecked()
    await expect(page.locator('#land-title')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed')
    await page.keyboard.press('Escape')
    await expectAirborne(page, '/contact')
  })

  test('at 400 % zoom Settings leaves the bar free, so its button closes it (WCAG 1.4.10)', async ({
    page,
  }) => {
    test.slow() // a flight under software WebGL
    await flyPaused(page)
    await foldAutopilot(page)
    for (const [width, height] of [
      [320, 200],
      [320, 256],
      [360, 225],
    ] as const) {
      await page.setViewportSize({ width, height })
      await page.clock.runFor(200)
      const tops = await page
        .locator('.flight-bar button')
        .evaluateAll((all) => all.map((button) => Math.round(button.getBoundingClientRect().top)))
      expect(new Set(tops).size, `rows at ${width} px`).toBeLessThanOrEqual(2)
      await expect(opener(page)).toHaveAccessibleName('Terminal')
      await settings(page).click()
      await expect(panel(page)).toBeVisible()
      // A real click: it fails if anything lies over the button.
      await settings(page).click({ timeout: 5000 })
      await expect(panel(page)).toHaveCount(0)
    }
  })

  test('the bar is one row at 768, 1024 and 1280 px, with wide fonts too; its panel is accessible (21, 22)', async ({
    page,
  }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await flyIn(page)
    const rows = () =>
      page.locator('.flight-bar button').evaluateAll((buttons) => {
        const tops = buttons.map((button) => Math.round(button.getBoundingClientRect().top))
        const right = Math.max(...buttons.map((button) => button.getBoundingClientRect().right))
        return { rows: new Set(tops).size, over: right > innerWidth }
      })
    const check = async (fonts: string) => {
      for (const width of [768, 1024, 1280]) {
        await page.setViewportSize({ width, height: 800 })
        await expect.poll(rows, `${fonts} fonts at ${width} px`).toEqual({ rows: 1, over: false })
        await expect(settings(page)).toBeVisible()
      }
    }
    await check('own')
    await useWideFonts(page)
    await check('wide')
    // Here, because axe needs a clock that runs.
    await settings(page).click()
    await expect(panel(page)).toBeVisible()
    const audit = await new AxeBuilder({ page }).include('.flight-hud').analyze()
    expect(audit.violations).toEqual([])
  })

  test.describe('when the 3D fails', () => {
    test.use({ crashHook: true })
    test('in flight: the rocket is back on the plain page', async ({ page }) => {
      await page.goto('/')
      await waitForUniverse(page, 'ready')
      await flyIn(page)
      await waitForCursor(page)
      await page.mouse.move(12, 700)
      await expectLook(page, 'mark')
      await page.evaluate(() => Object.assign(window, { __spCrash: true }))
      await expect(flightHud(page)).toHaveCount(0)
      await expectLook(page, 'rocket')
      await expectOnly(page, 'rocket')
    })
  })
})

test('a phone has no Settings button (FR-010)', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a laptop has one')
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await flyIn(page)
  await expect(settings(page)).toHaveCount(0)
})
