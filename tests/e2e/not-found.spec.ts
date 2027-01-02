import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import {
  face,
  HELD_BACK,
  parkOnMap,
  pauseClock,
  pickInAutopilot,
  SMALL_WINDOWS,
  stepUntilAttr,
} from './support/flight.ts'
import { useWideFonts } from './support/fonts.ts'
import { open, send } from './support/terminal.ts'
import {
  expect,
  flightHud,
  listening,
  recordRequests,
  test,
  waitForUniverse,
} from './support/universe.ts'

// Feature 011, contracts/not-found.md, quickstart 11 to 15 and 17: every wrong address.

// The browser logs the page's own status as an error. Nothing else may be missing.
// One pattern: Playwright takes a list of two for a value and its options.
test.use({ allowedConsoleErrors: [new RegExp(`status of (404|500)|${HELD_BACK.source}`)] })
const missing: string[] = []
test.beforeEach(({ page }) => {
  missing.length = 0
  page.on('response', (answer) => {
    if (answer.status() === 404 && !answer.request().isNavigationRequest())
      missing.push(answer.url())
  })
})
test.afterEach(() => expect(missing).toEqual([]))

/** How many documents the page has loaded, and a mark that a new one wouldn't have. */
async function keepWatch(page: Page) {
  await page.evaluate(() => {
    ;(window as unknown as { __kept?: boolean }).__kept = true
  })
  let documents = 0
  page.on('request', (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) documents++
  })
  return async () => {
    const kept = await page.evaluate(
      () => (window as unknown as { __kept?: boolean }).__kept === true,
    )
    expect({ documents, kept }).toEqual({ documents: 0, kept: true })
  }
}

test.describe('research R8: the 404 page is an ordinary page', () => {
  for (const path of ['/nope', '/projects/nope'])
    test(`${path}: a link and then Back never load the document again`, async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
      const answer = await page.goto(path)
      expect(answer!.status()).toBe(404)
      await listening(page)
      const sameDocument = await keepWatch(page)
      const title = page.getByRole('heading', { level: 1 })
      await page.getByRole('main').getByRole('link', { name: 'The map of every page' }).click()
      await expect(page).toHaveURL('/system')
      await expect(title).not.toHaveText('404 · lost in space')
      await sameDocument()
      await page.goBack()
      await expect(page).toHaveURL(path)
      await expect(title).toHaveText('404 · lost in space')
      await sameDocument()
    })
})

/** A flight home in real time: slow frames make it slower than the clock. */
const LONG = process.env.CI ? 90_000 : 30_000
const box = (page: Page) => page.getByRole('region', { name: '404 · lost in space' })
const home = (page: Page) => page.getByRole('button', { name: 'Autopilot home' })
const entries = (page: Page) => page.evaluate(() => history.length)
const title = (page: Page) => page.getByRole('heading', { level: 1, name: '404 · lost in space' })

/** Opens a wrong address and waits until its scene has printed in. */
async function getLost(page: Page, path = '/nope') {
  await page.goto(path)
  await expect(title(page)).toBeVisible()
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 60_000 })
  await expect(box(page)).toBeVisible()
}

async function noViolations(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .exclude('.grain')
    .analyze()
  expect(
    result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`),
  ).toEqual([])
}

test.describe('the page', () => {
  const MADE_UP = [
    '/nope',
    '/lost',
    '/405',
    '/projects/nope',
    '/projects/project-1/more',
    '/a/b/c/d',
    '/about-me',
    '/caf%C3%A9',
    '/system/nope',
    '/index.php',
  ]

  for (const scripting of [true, false])
    test(`ten made-up addresses, scripting ${scripting ? 'on' : 'off'} (11, SC-005)`, async ({
      browser,
      isMobile,
      viewport,
    }) => {
      const context = await browser.newContext({
        javaScriptEnabled: scripting,
        viewport,
        isMobile,
        // Only the page here; the scene has its own tests.
        storageState: {
          cookies: [],
          origins: [
            {
              origin: new URL(test.info().project.use.baseURL!).origin,
              localStorage: [{ name: 'sp:view', value: 'plain' }],
            },
          ],
        },
      })
      const page = await context.newPage()
      for (const path of MADE_UP) {
        const answer = await page.goto(path)
        expect(answer!.status(), path).toBe(404)
        await expect(title(page), path).toBeVisible()
        await expect(page.getByText('This address drifted out of the solar system.')).toBeVisible()
        await expect(page.locator('main a[href="/"]')).toHaveText('Back to the home page')
        await expect(page.locator('main a[href="/system"]')).toHaveText('The map of every page')
      }
      await context.close()
    })

  test('nothing for axe to find, and no sideways scroll at 400 % zoom (11)', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
    await page.goto('/nope')
    await noViolations(page)
    await page.setViewportSize({ width: 320, height: 256 })
    await expect(title(page)).toBeInViewport()
    const wider = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(wider).toBeLessThanOrEqual(0)
    // The page cuts off the planet, and would do so with words that are too wide.
    await useWideFonts(page)
    const words = page.locator('main :is(h1, p, a)')
    await expect(words).toHaveCount(4)
    for (const word of await words.all()) {
      const { x, width } = (await word.boundingBox())!
      const inside = await word.evaluate((el) => el.scrollWidth - el.clientWidth)
      expect.soft(x).toBeGreaterThanOrEqual(0)
      expect.soft(x + width).toBeLessThanOrEqual(320)
      expect.soft(inside).toBeLessThanOrEqual(0)
    }
  })

  test('plain view remembered: nothing 3D is asked for (N2)', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
    const asked = recordRequests(page)
    await page.goto('/nope')
    await expect(page.getByRole('button', { name: 'Enter the universe' })).toBeVisible()
    await page.waitForLoadState('networkidle')
    expect(asked.filter((url) => url.includes('/universe/'))).toEqual([])
  })

  test('a wrong link on a page of the site: the page stays plain (15, N3)', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
    await page.goto('/about')
    await listening(page)
    await page.evaluate(() => {
      const link = document.createElement('a')
      link.href = '/nope'
      link.textContent = 'a wrong link'
      document.querySelector('main')!.prepend(link)
    })
    await page.addInitScript(() => localStorage.removeItem('sp:view'))
    const asked = recordRequests(page)
    await page.getByRole('link', { name: 'a wrong link' }).click()
    await expect(title(page)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Enter the universe' })).toBeVisible()
    await page.waitForLoadState('networkidle')
    expect(asked.filter((url) => url.includes('/universe/'))).toEqual([])
  })
})

test.describe('the scene', () => {
  // Real time: downloads, software rendering and the print-in run as a visitor would see them.
  test.describe.configure({ timeout: process.env.CI ? 240_000 : 90_000 })
  test.use({ patient: true })

  test('the page first, then lost beside the planet; Autopilot home (12, 13, N1, N6, N10)', async ({
    page,
    three,
  }) => {
    await page.goto('/projects/nope')
    await expect(title(page)).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
    const before = await entries(page)
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 60_000 })
    await expect(page.locator('#announcer')).toHaveText(
      '404, lost in space. Autopilot home, or Escape, flies back.',
    )
    await expect(page).toHaveURL('/projects/nope')
    expect((await three.transform('planet-404'))!.visible).toBe(true)
    await expect(page.locator('.land-prompt')).toHaveCount(0)
    await noViolations(page)
    await expect(page.locator('#flight-area')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(home(page)).toBeFocused()

    const sameDocument = await keepWatch(page)
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL('/system')
    await expect(box(page)).toHaveCount(0)
    await expect(page.locator('#announcer')).toHaveText('Back beside Earth.', { timeout: LONG })
    await expect(flightHud(page)).not.toHaveAttribute('data-outside')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(await entries(page)).toBe(before)
    expect(await page.evaluate(() => localStorage.getItem('sp:found404'))).toBeNull()

    // 14: a landing, a take-off and Back, in the same document (research R8).
    await pickInAutopilot(page, '/about')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed', { timeout: LONG })
    await expect(page).toHaveURL('/about')
    expect(await entries(page)).toBe(before + 1)
    await page.goBack()
    await expect(page).toHaveURL('/system')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await sameDocument()
  })

  test('a pick while lost lands there; Back shows the page, and the button goes back in (N4, N11, N12)', async ({
    page,
    three,
  }) => {
    await getLost(page)
    const before = await entries(page)
    const sameDocument = await keepWatch(page)
    await pickInAutopilot(page, '/about')
    await expect(box(page)).toHaveCount(0)
    await expect(page).toHaveURL('/nope')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed', { timeout: LONG })
    await expect(page).toHaveURL('/about')
    expect(await entries(page)).toBe(before + 1)
    await page.goBack()
    await expect(page).toHaveURL('/nope')
    await expect(page.locator('.universe-layer')).toHaveAttribute('data-journey', 'parked')
    await expect(title(page)).toBeVisible()
    await page.getByRole('button', { name: 'Enter the universe' }).click()
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 60_000 })
    await expect(box(page)).toBeVisible()
    const [ship, planet] = [
      (await three.transform('ship'))!,
      (await three.transform('planet-404'))!,
    ]
    expect(Math.hypot(ship.x - planet.x, ship.z - planet.z)).toBeLessThan(10)
    await sameDocument()
  })

  test('open .planet-404 in the terminal while lost lands there (T043)', async ({ page }) => {
    await getLost(page)
    await open(page)
    // With the terminal's own step, which Back leaves ahead.
    const before = await entries(page)
    await send(page, 'open .planet-404')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed', { timeout: LONG })
    await expect(page.getByRole('dialog', { name: 'Lost & found' })).toBeVisible()
    await expect(page).toHaveURL('/system')
    expect(await entries(page)).toBe(before)
  })

  test('"Open the map", where the terminal did not load, shows the map and not this page', async ({
    page,
  }) => {
    await getLost(page)
    const before = await entries(page)
    await parkOnMap(page)
    await expect(page).toHaveURL('/system')
    await expect(title(page)).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await entries(page)).toBe(before)
  })

  test('Plain view goes back to the page, and is remembered (N9)', async ({ page }) => {
    await getLost(page)
    await box(page).getByRole('button', { name: 'Plain view' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
    await expect(title(page)).toBeVisible()
    await expect(page).toHaveURL('/nope')
    expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBe('plain')
  })

  test('steering takes over, and back inside by hand the address follows (13, N7, N8)', async ({
    page,
    three,
  }) => {
    await page.clock.install({ time: Date.parse('2026-12-23T12:00:00Z') })
    await getLost(page)
    await pauseClock(page)
    const before = await entries(page)
    // Right beside the planet: who got lost is offered no landing (N10).
    const planet = (await three.transform('planet-404'))!
    const toPlanet = async () => {
      const ship = (await three.transform('ship'))!
      return { x: ship.x - planet.x, z: ship.z - planet.z }
    }
    const from = await toPlanet()
    await face(page, three, () => Math.atan2(from.x, from.z), 0.05)
    await page.keyboard.down('w')
    let near = Infinity
    for (let i = 0; i < 50 && near > 4; i++) {
      await page.clock.runFor(100)
      const { x, z } = await toPlanet()
      near = Math.hypot(x, z)
    }
    await page.keyboard.up('w')
    expect(near).toBeLessThanOrEqual(4)
    await page.clock.runFor(300)
    await expect(page.locator('.land-prompt')).toHaveCount(0)
    await expect(flightHud(page)).not.toHaveAttribute('data-in-range')
    const { x, z } = (await three.transform('ship'))!
    await face(page, three, () => Math.atan2(x, z), 0.05)
    await expect(page).toHaveURL('/nope')
    await page.keyboard.down('Shift')
    await page.keyboard.down('w')
    await stepUntilAttr(page, 'data-outside', null)
    await page.keyboard.up('w')
    await page.keyboard.up('Shift')
    await expect(box(page)).toHaveCount(0)
    await expect(page).toHaveURL('/system')
    expect(await entries(page)).toBe(before)
  })

  test('Esc flies home; steering on the way brings the box back (13, N6, N7)', async ({ page }) => {
    await page.clock.install({ time: Date.parse('2026-12-23T12:00:00Z') })
    await getLost(page)
    await pauseClock(page)
    await page.keyboard.press('Escape')
    await expect(flightHud(page)).toHaveAttribute('data-target', 'home')
    await expect(page).toHaveURL('/system')
    await page.clock.runFor(300)
    await page.keyboard.press('a', { delay: 50 })
    await page.clock.runFor(100)
    await expect(flightHud(page)).not.toHaveAttribute('data-target')
    await expect(box(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await stepUntilAttr(page, 'data-outside', null)
    await stepUntilAttr(page, 'data-target', null)
    await page.clock.runFor(100)
    await expect(page.locator('#announcer')).toHaveText('Back beside Earth.')
  })

  test('reduced motion: a fade in, and a fade home (17)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await getLost(page)
    await home(page).click()
    await expect(page.locator('#announcer')).toHaveText('Back beside Earth.', { timeout: LONG })
    await expect(flightHud(page)).not.toHaveAttribute('data-outside')
    await expect(page).toHaveURL('/system')
  })

  test('the box never covers the bar, also at 400 % zoom, and its buttons can be reached', async ({
    page,
  }) => {
    await getLost(page)
    for (const [width, height] of SMALL_WINDOWS) {
      await page.setViewportSize({ width, height })
      const size = `${width} x ${height}`
      const [bar, card] = [
        (await page.locator('.flight-bar').boundingBox())!,
        (await box(page).boundingBox())!,
      ]
      expect.soft(card.y, size).toBeGreaterThanOrEqual(bar.y + bar.height - 1)
      expect.soft(card.y + card.height, size).toBeLessThanOrEqual(height)
      const round = page.locator('.boost')
      const boost = (await round.count()) ? await round.boundingBox() : null
      if (boost)
        expect
          .soft(
            // Under 35rem wide and 30rem high there is no room: the box lies over them.
            (width < 560 && height < 480) ||
              card.x + card.width <= boost.x ||
              card.y + card.height <= boost.y,
            `Boost, ${size}`,
          )
          .toBe(true)
      for (const name of ['Autopilot home', 'Plain view']) {
        const button = box(page).getByRole('button', { name })
        await button.scrollIntoViewIfNeeded()
        await button.click({ trial: true, timeout: 10_000 })
      }
    }
  })
})

test('the 3D fails to load: the page, with the usual notice (N5)', async ({ page }) => {
  await page.route('**/universe/files.json', (route) => route.fulfill({ status: 500 }))
  await page.goto('/nope')
  await expect(title(page)).toBeVisible()
  await waitForUniverse(page, 'failed')
  await expect(title(page)).toBeVisible()
  await expect(page).toHaveURL('/nope')
})
