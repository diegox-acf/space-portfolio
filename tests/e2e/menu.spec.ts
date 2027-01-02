import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { flyPaused, foldAutopilot, labelCentre, landAt } from './support/flight.ts'
import { useWideFonts } from './support/fonts.ts'
import { choose, menu, menuButton, openMenu, screenControls } from './support/menu.ts'
import { expectSky, NIGHT, skyHud } from './support/sky.ts'
import { expect, flightHud, flyIn, settled, test, waitForUniverse } from './support/universe.ts'

// Feature 013, US1: one menu on three screens (quickstart 1 to 4 and 20; contracts/menu.md).
test.describe.configure({ timeout: 90_000 })

const axe = async (page: Page, where: string) =>
  expect((await new AxeBuilder({ page }).include(where).analyze()).violations).toEqual([])
async function openHero(page: Page) {
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await settled(page)
}
async function openSky(page: Page) {
  await page.goto('/sky')
  await expectSky(page)
}
/** The controls that show, with their boxes. */
const controls = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((all) =>
    all
      .filter((one) => one.checkVisibility({ visibilityProperty: true }))
      .map((one) => {
        const { left, top, right, bottom } = one.getBoundingClientRect()
        const name = one.getAttribute('aria-label') ?? one.textContent
        return { name, left, top, right, bottom }
      }),
  )
type Box = Awaited<ReturnType<typeof controls>>[number]
function expectApart(boxes: Box[], width: number, where: string) {
  for (const [i, a] of boxes.entries()) {
    expect(a.left, `${a.name}, ${where}`).toBeGreaterThanOrEqual(0)
    expect(a.right, `${a.name}, ${where}`).toBeLessThanOrEqual(width)
    for (const b of boxes.slice(i + 1)) {
      const apart = a.left >= b.right || b.left >= a.right || a.top >= b.bottom || b.top >= a.bottom
      expect(apart, `${a.name} and ${b.name}, ${where}`).toBe(true)
    }
  }
}
function expectOneRow(boxes: Box[], where: string) {
  expect(new Set(boxes.map(({ top }) => Math.round(top))).size, `rows, ${where}`).toBe(1)
  for (const { name, bottom } of boxes) expect(bottom, `${name}, ${where}`).toBeLessThanOrEqual(60)
}
/** Nothing begins: the ship flies on by itself, and nobody steers it. */
const expectFree = async (page: Page) => {
  await expect(flightHud(page)).toHaveAttribute('data-journey', /^(flying|approaching)$/)
  await expect(flightHud(page)).not.toHaveAttribute('data-target')
}

test.describe('the bars', () => {
  const SIZES = [
    [360, 640],
    [320, 568],
    [568, 320],
  ] as const

  test('one row on the smallest phones, and nothing lies over anything (SC-001)', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'phone sizes')
    await page.addInitScript(() => localStorage.setItem('sp:last', '/contact'))
    await openHero(page)
    const sizes = async (bar: string, all: string) => {
      for (const [width, height] of SIZES) {
        const where = `${width} × ${height}`
        await page.setViewportSize({ width, height })
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(done)))
        expectOneRow(await controls(page, bar), where)
        expectApart(await controls(page, all), width, where)
      }
    }
    await sizes('.hero-corner > button', '.hero-corner > button, .hero button')
    await flyIn(page)
    await sizes('.flight-bar > button', '.flight-bar > button, .flight-hud .boost')
    await openSky(page)
    await sizes('.flight-bar > button', '.flight-bar > button, .sky-strip button, .sky-compass')
  })

  test('with wide fonts too, and "Start" beside the patch', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone sizes')
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/contact')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed', { timeout: 60_000 })
    await useWideFonts(page)
    const bar = await controls(page, '.flight-bar > button')
    expect(bar.map(({ name }) => name)[0]).toContain('Start')
    expectOneRow(bar, 'wide fonts')
    expectApart(bar, 320, 'wide fonts')
  })

  test('the menu button has the same place on all three screens (ME2)', async ({ page }) => {
    await openHero(page)
    const place = async () => (await menuButton(page).boundingBox())!
    const first = await place()
    expect(first.y).toBe(12)
    expect(page.viewportSize()!.width - first.x - first.width).toBeCloseTo(12, 0)
    await flyIn(page)
    expect(await place()).toEqual(first)
    await openSky(page)
    expect(await place()).toEqual(first)
  })
})

test.describe('everything is at most two presses away (SC-002)', () => {
  test('on the landing page: the links lead to their pages', async ({ page }) => {
    await openHero(page)
    await openMenu(page)
    await axe(page, '.corner-slot')
    await menu(page).getByRole('link', { name: 'Contact' }).click()
    await expect(page).toHaveURL(/\/contact$/)
    await page.goBack()
    await waitForUniverse(page, 'ready')
    await openMenu(page)
    await menu(page).getByRole('link', { name: 'Colophon' }).click()
    await expect(page).toHaveURL(/\/colophon$/)
  })

  test('on the landing page: plain view', async ({ page }) => {
    await openHero(page)
    await choose(page, 'Plain view')
    await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
    await expect(page.locator('#hero-name')).toBeFocused()
  })

  test('in the sky: its arrows and switches, and the picture goes on behind them', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openSky(page)
    await openMenu(page)
    await menu(page).getByRole('button', { name: 'Look right' }).click()
    await expect(page.locator('#sky-facing')).toHaveText(/^Facing (south|north)-(west|east),/)
    await menu(page).getByRole('switch', { name: 'Skills' }).click()
    await expect(menu(page).getByRole('switch', { name: 'Constellations' })).not.toBeChecked()
    await expect(page.getByRole('list', { name: 'Skills in the sky' })).toBeAttached()
    await axe(page, '.sky-hud')
  })
  test.use({ testDate: NIGHT, timezoneId: 'Europe/Madrid' })
})

test.describe('closing it (ME9, ME10)', () => {
  test('a press beside it, on a planet, closes it and does nothing else', async ({
    page,
    isMobile,
  }) => {
    test.slow()
    await flyPaused(page)
    await foldAutopilot(page)
    const planet = await labelCentre(page, '/contact')
    await openMenu(page)
    const box = (await menu(page).boundingBox())!
    // The place lies beside the menu, or this proves nothing.
    expect(planet.y < box.y || planet.x < box.x).toBe(true)
    for (let i = 0; i < 2; i++) {
      if (i) await openMenu(page)
      if (isMobile) await page.touchscreen.tap(planet.x, planet.y)
      else await page.mouse.click(planet.x, planet.y)
      await expect(menu(page)).toHaveCount(0)
      await expect(menuButton(page)).toBeFocused()
      await page.clock.runFor(100)
      await expectFree(page)
      await expect(page.locator('.place-label')).toHaveCount(0)
    }
    await openMenu(page)
    await page.keyboard.press('Escape')
    await expect(menu(page)).toHaveCount(0)
    await expect(menuButton(page)).toBeFocused()
    await expectFree(page)
  })

  test('only one at a time with the autopilot’s list (ME12)', async ({ page }) => {
    test.slow()
    await flyPaused(page)
    await expect(page.locator('#autopilot')).toBeVisible()
    await openMenu(page)
    await expect(page.locator('#autopilot')).toBeHidden()
    await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
    await expect(menu(page)).toHaveCount(0)
    await expect(page.locator('#autopilot')).toBeVisible()
  })

  test('the sheet has a title and a cross on a phone, the panel has neither on a laptop', async ({
    page,
    isMobile,
  }) => {
    await openHero(page)
    await openMenu(page)
    const cross = menu(page).getByRole('button', { name: 'Close menu' })
    await expect(menu(page).getByRole('heading', { name: 'Menu' })).toBeVisible({
      visible: isMobile,
    })
    await expect(cross).toBeVisible({ visible: isMobile })
    if (!isMobile) return
    await cross.tap()
    await expect(menu(page)).toHaveCount(0)
    await expect(menuButton(page)).toBeFocused()
  })
})

test.describe('with a card open (ME13 to ME15)', () => {
  test('Tab goes through the card and the menu, and round again', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a keyboard')
    test.slow()
    await flyPaused(page)
    await landAt(page, '/contact')
    /** Tab until the focus is in `goal`; where else it was on the way. */
    const tabTo = async (goal: string, key = 'Tab') => {
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press(key)
        const at = await page.evaluate((selector) => {
          const { activeElement } = document
          if (activeElement?.matches(selector)) return 'there'
          return activeElement?.closest('.land-card, .menu') ? 'inside' : 'outside'
        }, goal)
        if (at === 'there') return
        expect(at).toBe('inside')
      }
      throw new Error(`Tab never reached ${goal}`)
    }
    await tabTo('.menu-button')
    await page.keyboard.press('Enter')
    await expect(menu(page).getByRole('button', { name: 'Terminal' })).toBeFocused()
    await expect(menu(page).getByRole('button', { name: /^Camera/ })).toBeDisabled()
    await tabTo('.land-card *')
    await tabTo('.menu-button')
    await tabTo('.land-card *')
    await tabTo('.menu *', 'Shift+Tab')
    await page.clock.resume()
    await axe(page, '.flight-hud')
    await page.keyboard.press('Escape')
    await expect(page.locator('#land-title')).toBeFocused()
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed')
  })

  test('the menu lies above the card, also where the card takes the whole window', async ({
    page,
    isMobile,
  }) => {
    test.slow()
    await flyPaused(page)
    await landAt(page, '/contact')
    if (!isMobile) await page.setViewportSize({ width: 320, height: 256 })
    // Real clicks: they fail if anything lies over what they press.
    await openMenu(page)
    await menu(page).getByRole('button', { name: 'Terminal' }).click({ trial: true })
    await menuButton(page).click()
    await expect(menu(page)).toHaveCount(0)
  })
})

test('at 400 % zoom every entry can be reached, and the bar stays free (ME6, SC-008)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'zoom is checked on the laptop')
  await page.setViewportSize({ width: 320, height: 256 })
  const check = async (where: string) => {
    await openMenu(page)
    const box = (await menu(page).boundingBox())!
    expect(box.y).toBeGreaterThanOrEqual(56)
    expect(box.y + box.height).toBeLessThanOrEqual(256)
    for (const entry of await menu(page).locator('.menu-entries :is(button, a, label)').all()) {
      await entry.scrollIntoViewIfNeeded()
      await expect(entry).toBeInViewport({ ratio: 1 })
    }
    await axe(page, where)
    await menuButton(page).click()
    await axe(page, where)
  }
  await openHero(page)
  await check('.corner-slot')
  await flyIn(page)
  await check('.flight-hud')
  await openSky(page)
  await check('.sky-hud')
  await expect(skyHud(page)).toBeVisible()
  await expect(screenControls(page).getByRole('button', { name: 'Mute' })).toBeVisible()
})

test('with reduced motion the sheet doesn’t slide (FR-030)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openHero(page)
  await menuButton(page).click()
  await expect(menu(page)).toHaveCSS('animation-name', 'none')
})
