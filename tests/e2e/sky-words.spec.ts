import AxeBuilder from '@axe-core/playwright'
import { rememberPlain } from './support/plain.ts'
import { expectHill, expectSky, goIn, NIGHT, openHill, sign, skyHud } from './support/sky.ts'
import { lastBlock, open, run, send, terminal } from './support/terminal.ts'
import { expect, settled, test } from './support/universe.ts'

// Feature 009, US2: what is up tonight, in words (contracts/tonight.md; FR-027, SC-012).
test.describe.configure({ timeout: 90_000 })
test.use({ testDate: NIGHT, timezoneId: 'Europe/Madrid' })

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
type Page = import('@playwright/test').Page
async function violations(page: Page, ...off: string[]) {
  await settled(page)
  const { violations } = await new AxeBuilder({ page })
    .withTags(TAGS)
    .exclude('.grain')
    .disableRules(off)
    .analyze()
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)
}

test('the page works out tonight’s sky, and nothing below it moves', async ({ page }) => {
  await rememberPlain(page)
  let shift = 0
  await page.exposeFunction('noteShift', (value: number) => (shift += value))
  await page.addInitScript(() => {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        void (window as unknown as { noteShift: (v: number) => void }).noteShift(
          (entry as unknown as { value: number }).value,
        )
    }).observe({ type: 'layout-shift', buffered: true })
  })
  await page.goto('/sky')
  await expect(
    page.getByText(/^Tonight’s sky from Madrid\. This is the sky at 22:0\d\./),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'The Moon' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Planets' })).toBeVisible()
  await expect(page.getByRole('main').getByText(/Orion/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Diego’s stack' })).toBeVisible()
  await page.waitForTimeout(500)
  expect(shift).toBeLessThan(0.02)
  expect(await violations(page)).toEqual([])
})

test.describe('by day', () => {
  test.use({ testDate: Date.parse('2027-01-20T12:00:00Z') })
  test('it shows tonight, and says so', async ({ page }) => {
    await rememberPlain(page)
    await page.goto('/sky')
    await expect(page.getByText(/The sun is up; showing tonight at 22:00\./)).toBeVisible()
  })
})

test.describe('without scripting', () => {
  test.use({ javaScriptEnabled: false })
  test('it says what it would work out, and shows the stack', async ({ page }) => {
    await page.goto('/sky')
    await expect(page.getByText(/This page works out tonight’s sky for your city/)).toBeVisible()
    await expect(page.locator('main noscript')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Diego’s stack' })).toBeVisible()
  })
})

test('the sky and the way in pass axe, and say the same as the page', async ({ page }) => {
  await openHill(page)
  // The hero's texts lie on a canvas that axe can't see behind.
  expect(await violations(page, 'color-contrast')).toEqual([])
  await sign(page).press('Enter')
  await expectSky(page)
  expect(await violations(page, 'color-contrast')).toEqual([])
  const words = page.locator('.sky-hud .sr-only').filter({ hasText: 'Constellations' })
  await expect(words.getByRole('heading', { name: 'Constellations' })).toBeAttached()
  await expect(words).toContainText('Orion')
})

// US5: "use my location" (quickstart 18 and 19; FR-024 to FR-026, SC-004).
test.describe('use my location', () => {
  /** Cape Town: the other half of the world, and digits that turn up nowhere else. */
  const CAPE = { latitude: -33.918273, longitude: 18.423645 }
  const button = (page: Page) => page.getByRole('button', { name: 'use my location' })
  /** In the strip: the page under the sky has one too, out of reach. */
  const inSky = (page: Page) => skyHud(page).getByRole('button', { name: 'use my location' })
  const caption = (page: Page) => page.locator('.sky-caption')

  /** Everything the page sends, stores, logs or puts in an address from now on. */
  async function watch(page: Page) {
    const seen: string[] = []
    page.on('request', (r) => seen.push(r.url(), r.postData() ?? '', JSON.stringify(r.headers())))
    page.on('console', (message) => seen.push(message.text()))
    page.on('pageerror', (error) => seen.push(error.message, error.stack ?? ''))
    page.on('framenavigated', (frame) => seen.push(frame.url()))
    return async () => {
      const kept = await page.evaluate(async () =>
        JSON.stringify([
          { ...localStorage },
          { ...sessionStorage },
          document.cookie,
          location.href,
          history.state,
          await indexedDB.databases(),
          await caches.keys(),
        ]),
      )
      expect([...seen, kept].join('\n')).not.toMatch(/33\.9|18\.4|918273|423645/)
    }
  }

  test('allowed: the sky, the caption and the sign follow, and it stays for the visit', async ({
    page,
    context,
  }) => {
    await context.setGeolocation(CAPE)
    await context.grantPermissions(['geolocation'])
    await openHill(page)
    const nothingLeft = await watch(page)
    await goIn(page)
    await expect(caption(page)).toContainText('Tonight’s sky from Madrid')
    expect(await page.getByRole('main').evaluate((e) => e.closest('[inert]') !== null)).toBe(true)
    await inSky(page).click()
    await expect(caption(page)).toContainText('Tonight’s sky from your location')
    // The other half of the world: the sky opens anew, to the north.
    await expect(page.locator('#sky-facing')).toHaveText(/^Facing north,/)
    await expect(inSky(page)).toBeFocused()

    await page.keyboard.press('Escape')
    await expectHill(page)
    await expect(sign(page)).toHaveText('Tonight’s sky over your location →')
    await goIn(page)
    await expect(caption(page)).toContainText('from your location')
    await nothingLeft()

    // A new visit starts with the guess.
    await rememberPlain(page)
    await page.reload()
    await expect(page.getByText(/^Tonight’s sky from Madrid\./)).toBeVisible()
    await nothingLeft()
  })

  test('the view keeps its direction in the same half of the world', async ({ page, context }) => {
    await context.setGeolocation({ latitude: 59.9, longitude: 10.7 })
    await context.grantPermissions(['geolocation'])
    await openHill(page)
    await goIn(page)
    await page.getByRole('button', { name: 'Look right' }).click()
    await page.getByRole('button', { name: 'Look right' }).click()
    await expect(page.locator('#sky-facing')).toHaveText(/^Facing south-west,/)
    await inSky(page).click()
    await expect(caption(page)).toContainText('from your location')
    // One step on from there, not from where the sky opens.
    await page.getByRole('button', { name: 'Look right' }).click()
    await expect(page.locator('#sky-facing')).toHaveText(/^Facing west,/)
  })

  test('blocked: the guess stays, with a message, and the strip keeps its controls', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Permissions.prototype.query = () => Promise.resolve({ state: 'denied' } as PermissionStatus)
    })
    await openHill(page)
    await goIn(page)
    await inSky(page).click()
    const note = skyHud(page).getByRole('status')
    await expect(note).toHaveText('Your browser blocks the location for this site')
    await expect(note).toBeInViewport({ ratio: 1 })
    await expect(caption(page)).toContainText('from Madrid')
    for (const control of await page.locator('.sky-strip button, .sky-switch').all())
      await expect(control).toBeInViewport({ ratio: 1 })
    expect(await violations(page, 'color-contrast')).toEqual([])
  })

  test('refused, ignored and not found, on the plain page', async ({ page }) => {
    await rememberPlain(page)
    // The browser's question, answered by the test.
    await page.addInitScript(() => {
      Permissions.prototype.query = () => Promise.resolve({ state: 'prompt' } as PermissionStatus)
      Geolocation.prototype.getCurrentPosition = (_, no) =>
        void Object.assign(window, {
          say: (code: number) => no!({ code } as GeolocationPositionError),
        })
    })
    await page.goto('/sky')
    const main = page.getByRole('main')
    const say = (code: number) =>
      page.evaluate((c) => (window as unknown as { say: (c: number) => void }).say(c), code)
    for (const [code, words] of [
      [1, 'No location, so this stays the sky over Madrid'],
      [3, 'Your location couldn’t be found'],
    ] as const) {
      await button(page).click()
      await expect(main.getByRole('button', { name: 'waiting for your browser' })).toBeVisible()
      await say(code)
      await expect(main.getByRole('status')).toHaveText(words)
      await expect(button(page)).toBeFocused()
    }
    await expect(page.getByText(/^Tonight’s sky from Madrid\./)).toBeVisible()
    expect(await violations(page)).toEqual([])
  })

  test('allowed on the plain page: its words follow', async ({ page, context }) => {
    await context.setGeolocation(CAPE)
    await context.grantPermissions(['geolocation'])
    await rememberPlain(page)
    await page.goto('/sky')
    const nothingLeft = await watch(page)
    await button(page).click()
    await expect(page.getByText(/^Tonight’s sky from your location\./)).toBeVisible()
    await nothingLeft()
  })
})

test.describe('the terminal (US6, contracts/tonight.md › The terminal)', () => {
  test.use({ allowedConsoleErrors: [/net::ERR_FAILED|Failed to load|ChunkLoadError/] })

  test('date and cat sky say what the sky says, over the page and in the sky', async ({ page }) => {
    await rememberPlain(page)
    await page.goto('/sky')
    const moon = (await page.locator('.sky-summary').getByText(/% lit/).textContent())!
    const lit = /[a-z ]+, \d+ % lit/i.exec(moon)![0]
    await open(page)
    await run(page, 'date')
    const block = lastBlock(page)
    await expect(block).toContainText('2027-01-20')
    await expect(block).toContainText(new RegExp(`MOON\\s*${lit}`, 'i'))
    await expect(block).toContainText(/PLANETS\s*[A-Z][a-z]+/)
    await expect(block).toContainText(/FOR\s*Madrid, now/)
    await run(page, 'cat sky')
    await expect(lastBlock(page)).toContainText(new RegExp(`MOON\\s*${lit}`, 'i'))
    await expect(lastBlock(page)).not.toContainText('2027-01-20')
    await lastBlock(page).getByRole('button', { name: 'open sky' }).click()
    await expect(lastBlock(page)).toContainText('› YOU ARE HERE')
    await expect(terminal(page)).toHaveCount(0)
  })

  test('the files don’t come: the date alone, and cat sky says so', async ({ page }) => {
    await rememberPlain(page)
    await page.route('**/*.js', async (route) => {
      const response = await route.fetch()
      if ((await response.text()).includes('sp:sky-tonight')) return route.abort()
      return route.fulfill({ response })
    })
    await page.goto('/about')
    await open(page)
    await run(page, 'date')
    await run(page, 'cat sky')
    await expect(lastBlock(page)).toContainText('The sky can’t be worked out right now.')
    await expect(page.locator('.terminal-block').nth(-2)).toHaveText(/2027-01-20$/)
  })

  test('its lines are in view once they are there', async ({ page }) => {
    await rememberPlain(page)
    await page.goto('/about')
    await open(page)
    // Enough text to fill the screen.
    await run(page, 'cat experience')
    await run(page, 'cat about')
    const output = page.locator('.terminal-block').first().locator('..')
    expect(await output.evaluate((box) => box.scrollHeight > box.clientHeight)).toBe(true)
    await send(page, 'cat sky')
    const offer = lastBlock(page).getByRole('button', { name: 'open sky' })
    await expect(offer).toBeInViewport()
    expect(await violations(page)).toEqual([])
  })
})
