import type { Page } from '@playwright/test'
import { HELD_BACK } from './support/flight.ts'
import {
  announcer,
  expectHill,
  expectSky,
  goIn,
  layer,
  NIGHT,
  openHill,
  recordSkyFiles,
  sign,
  skyHud,
} from './support/sky.ts'
import { expect, readManifest, test, waitForUniverse } from './support/universe.ts'

// Feature 009, US2: the address `/sky` (contracts/routes.md K5 to K10, K13, K15).
test.describe.configure({ timeout: 90_000 })
test.use({
  testDate: NIGHT,
  timezoneId: 'Europe/Madrid',
  patient: true,
  allowedConsoleErrors: [HELD_BACK],
})

const enter = (page: Page) => page.getByRole('button', { name: 'Enter the universe' })
const heading = (page: Page) => page.getByRole('heading', { level: 1, name: 'Tonight’s sky' })

test('a shared link: its page at once, then the sky prints over it (K6)', async ({
  page,
  request,
}) => {
  const manifest = await readManifest(request)
  // The solar system's own code never comes: the sky doesn't wait for it.
  const largest = manifest.system!.files.reduce((a, b) => (b.bytes > a.bytes ? b : a))
  await page.route(`**${largest.path}`, () => {})
  await page.goto('/sky')
  await expect(heading(page)).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
  const entries = await page.evaluate(() => history.length)
  await expectSky(page)
  await expect(announcer(page)).toHaveText('Universe on. Tonight’s sky from Madrid')
  await expect(page.locator('html')).toHaveAttribute('data-view', 'universe')
  await expect(page.locator('#main')).toHaveJSProperty('inert', true)
  expect(await page.evaluate(() => history.length)).toBe(entries)
  // "Diegox" leads to the landing page, which this visit hasn't seen (K3).
  await page.getByRole('button', { name: /Observatory$/ }).click()
  await expectHill(page)
  expect(await page.evaluate(() => history.length)).toBe(entries + 1)
  await expect(page.getByRole('button', { name: /Launch/ })).toBeVisible()
})

test('reduced motion: it fades in', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/sky')
  await expectSky(page)
})

test('a key while it loads: the page stays (K6)', async ({ page }) => {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route('**/universe/files.json', async (route) => {
    await held
    await route.continue().catch(() => {})
  })
  await page.goto('/sky')
  await waitForUniverse(page, 'loading')
  await page.keyboard.press('Tab')
  await waitForUniverse(page, 'off')
  release()
  await expect(enter(page)).toBeVisible()
  await page.waitForTimeout(1500)
  await expect(page.locator('canvas')).toHaveCount(0)
})

test('plain view remembered: only the page, and the button leads into the sky (K7, K8, K9)', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('sp:test-seeded')) return
    sessionStorage.setItem('sp:test-seeded', '1')
    localStorage.setItem('sp:view', 'plain')
  })
  const files = recordSkyFiles(page)
  await page.goto('/sky')
  await expect(page.getByText(/^Tonight’s sky from Madrid\./)).toBeVisible()
  await page.waitForLoadState('networkidle')
  // The words' file only.
  expect(files).toHaveLength(1)
  await expect(page.locator('canvas')).toHaveCount(0)

  await enter(page).click()
  await expectSky(page)
  expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBe('universe')
  const entries = await page.evaluate(() => history.length)
  await page.getByRole('button', { name: 'plain view' }).click()
  await expect(heading(page)).toBeVisible()
  await expect(skyHud(page)).toHaveCount(0)
  await expect(page).toHaveURL(/\/sky$/)
  await expect(page.locator('#main')).toHaveJSProperty('inert', false)
  expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBe('plain')
  expect(await page.evaluate(() => history.length)).toBe(entries)
})

test('forward from the landing page shows the plain page, which offers the sky (K5)', async ({
  page,
}) => {
  await openHill(page)
  await goIn(page)
  await page.goBack()
  await expectHill(page)
  await page.goForward()
  await expect(heading(page)).toBeVisible()
  await expect(skyHud(page)).toHaveCount(0)
  await enter(page).click()
  await expectSky(page)
})

test('a link to it on a plain page opens the page (K10)', async ({ page }) => {
  // From the hero's sections every page stays plain (D-092), and so does this one.
  await openHill(page)
  await page.locator('main a[href^="/projects/"]').first().click()
  await page.getByRole('banner').getByRole('link', { name: 'Map' }).click()
  await page.getByRole('main').getByRole('link', { name: 'Tonight’s sky' }).click()
  await expect(heading(page)).toBeVisible()
  await expect(page).toHaveURL(/\/sky$/)
  await expect(skyHud(page)).toHaveCount(0)
})

/** From a page of this visit to the hill: that page is one step Back in the same document. */
async function hillAfterAbout(page: Page) {
  await openHill(page)
  await page.locator('main a[href="/about"]').first().click()
  await expect(page).toHaveURL(/\/about$/)
  await page
    .getByRole('banner')
    .getByRole('link', { name: /Diegox/ })
    .click()
  await expect(page).toHaveURL(/\/$/)
  await expect(sign(page)).toBeVisible()
}
/** The page counts, and nothing of the sky is left; one step Forward, the hill is whole. */
async function expectAboutThenHill(page: Page) {
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.getByRole('heading', { level: 1, name: 'About' })).toBeVisible()
  await expect(skyHud(page)).toHaveCount(0)
  await expect(page.locator('#main')).toHaveJSProperty('inert', false)
  await expect(announcer(page)).not.toHaveText('Observatory.')
  await page.goForward()
  await expect(page).toHaveURL(/\/$/)
  await expect(layer(page)).toHaveAttribute('data-journey', 'hero')
  await expect(page.getByRole('button', { name: /Launch/ })).toBeVisible()
  // The name's moving letters and the trail stand where the hill is.
  for (const name of ['.universe-ink', '.universe-trail'])
    await expect
      .poll(() =>
        page.locator(name).evaluate((canvas) => Math.round(canvas.getBoundingClientRect().left)),
      )
      .toBe(0)
}

test.describe('the last address counts (K15)', () => {
  test('Back twice at once from the sky', async ({ page }) => {
    await hillAfterAbout(page)
    await goIn(page)
    await page.evaluate(() => history.go(-2))
    await expectAboutThenHill(page)
  })

  test('Back in the middle of the turn', async ({ page }) => {
    await hillAfterAbout(page)
    await sign(page).press('Enter')
    await expect(layer(page)).toHaveAttribute('data-journey', 'turning')
    await page.goBack()
    await expectAboutThenHill(page)
  })

  test('Back while the sky prints in', async ({ page }) => {
    await openHill(page)
    await goIn(page)
    await page.goBack()
    await expectHill(page)
    await page.goForward()
    await enter(page).click()
    await expect(layer(page)).toHaveAttribute('data-journey', 'printing')
    await page.goBack()
    await expectHill(page)
    await page.waitForTimeout(1000)
    await expect(page).toHaveURL(/\/$/)
  })
})
