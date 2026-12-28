import type { Page } from '@playwright/test'
import { motion } from '../../tokens/generated/tokens.ts'
import { HELD_BACK, pauseClock } from './support/flight.ts'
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
  turnHalfway,
} from './support/sky.ts'
import { lastBlock, open, run, send, step, terminal } from './support/terminal.ts'
import {
  expect,
  flightHud,
  launch,
  readManifest,
  skipWarp,
  test,
  waitForUniverse,
} from './support/universe.ts'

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

test('reduced motion: a shared link leads there too', async ({ page }) => {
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
  // The words' file only, also after a while.
  await page.waitForTimeout(2000)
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
    await turnHalfway(page)
    await page.goBack()
    await page.clock.resume()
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
    await expect(skyHud(page)).toHaveCount(0)
  })
})

/** `open <name>` in the console, which says this and goes off. */
async function openByTerminal(page: Page, name: string, says: string) {
  await open(page)
  await send(page, `open ${name}`)
  await expect(lastBlock(page)).toContainText(says)
  await expect(terminal(page)).toHaveCount(0)
}
const inTheAutopilot = (page: Page) =>
  page.getByRole('menuitem', { name: 'Tonight’s sky', exact: true })
/** In flight, launched from the hill. */
async function fly(page: Page) {
  await openHill(page)
  await launch(page)
  await skipWarp(page)
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 30_000 })
  await expect(page).toHaveURL(/\/system$/)
}
const entriesOf = (page: Page) => page.evaluate(() => history.length)

/** Holds the answer to the sky's files until it is told what to do with them. */
async function holdSky(page: Page) {
  let decide = (_: 'go' | 'abort') => {}
  const told = new Promise<'go' | 'abort'>((resolve) => (decide = resolve))
  await page.route('**/*.js', async (route) => {
    const response = await route.fetch()
    const body = await response.text()
    if (/sp:sky-(screen|stars)/.test(body) && (await told) === 'abort') return route.abort()
    await route.fulfill({ response, body }).catch(() => {})
  })
  return (what: 'go' | 'abort') => decide(what)
}

test.describe('from the flight (K11, K12, K14)', () => {
  test.use({
    allowedConsoleErrors: [new RegExp(`${HELD_BACK.source}|Failed to load|ChunkLoadError`)],
  })

  test('the last entry of the autopilot: the return ends in the sky, and Back is the flight’s page', async ({
    page,
  }) => {
    test.slow()
    await fly(page)
    const entries = await entriesOf(page)
    // The first flight opens the menu.
    await inTheAutopilot(page).click()
    await expect(layer(page)).toHaveAttribute('data-journey', 'returning')
    await expectSky(page)
    await expect(announcer(page)).toHaveText('Tonight’s sky from Madrid')
    await expect(page.locator('#main')).toHaveJSProperty('inert', true)
    expect(await entriesOf(page)).toBe(entries + 1)
    // The hill is a page further on: the flight is behind this one (K3).
    await page.keyboard.press('Escape')
    await expectHill(page)
    expect(await entriesOf(page)).toBe(entries + 2)
    await page.goBack()
    await expect(heading(page)).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL(/\/system$/)
    await expect(page.locator('#main')).toHaveJSProperty('inert', false)
    await expect(layer(page)).toBeHidden()
  })

  test('reduced motion: a fade instead of the warp', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    // The files are there already, so only the return itself takes time.
    await openHill(page)
    await goIn(page)
    await page.keyboard.press('Escape')
    await expectHill(page)
    await launch(page)
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 30_000 })
    await expect(page).toHaveURL(/\/system$/)
    await inTheAutopilot(page).waitFor()
    await pauseClock(page)
    await inTheAutopilot(page).click()
    await expect(page).toHaveURL(/\/sky$/)
    let passed = 0
    await expect
      .poll(
        async () => {
          await page.clock.runFor(50)
          passed += 50
          return layer(page).getAttribute('data-journey')
        },
        { intervals: [0], timeout: 30_000 },
      )
      .toBe('sky')
    expect(passed).toBeLessThan(motion.duration.warpReturn)
  })

  test('its files don’t come: the page, with the message and the focus on its heading', async ({
    page,
  }) => {
    const decide = await holdSky(page)
    await fly(page)
    await inTheAutopilot(page).click()
    await expect(layer(page)).toHaveAttribute('data-journey', 'returning')
    decide('abort')
    await expect(page.getByRole('alert').getByText('The sky couldn’t be drawn.')).toBeVisible({
      timeout: 30_000,
    })
    await expect(page).toHaveURL(/\/sky$/)
    await expect(layer(page)).toHaveAttribute('data-journey', 'hero', { timeout: 30_000 })
    await expect(heading(page)).toBeFocused()
    await expect(page.locator('#main')).toHaveJSProperty('inert', false)
    await expect(announcer(page)).not.toHaveText('Observatory.')
  })

  // The files are still on their way, so the return holds: Back certainly comes in the middle of it.
  test('Back while the return waits for the files: it goes on without the sky', async ({
    page,
  }) => {
    await holdSky(page)
    await fly(page)
    await inTheAutopilot(page).click()
    await expect(page).toHaveURL(/\/sky$/)
    await expect(layer(page)).toHaveAttribute('data-journey', 'returning')
    await page.goBack()
    await expect(page).toHaveURL(/\/system$/)
    // Long before the files would have been given up.
    await expect(layer(page)).toHaveAttribute('data-journey', 'hero', { timeout: 14_000 })
    await expect(skyHud(page)).toHaveCount(0)
    await expect(page.locator('#main')).toHaveJSProperty('inert', false)
    await expect(page.locator('main h1')).toBeFocused()
    await expect(announcer(page)).not.toHaveText(/Tonight’s sky/)
  })
})

test.describe('open in the terminal (K16 to K20)', () => {
  test('over the hill, and in the sky', async ({ page }) => {
    await openHill(page)
    const entries = await entriesOf(page)
    await openByTerminal(page, 'sky', '› OPENING /sky')
    await expectSky(page)
    expect(await entriesOf(page)).toBe(entries + 1)
    await openByTerminal(page, 'sky', '› YOU ARE HERE')
    // Nothing moved: the focus is back on the button that opened the terminal.
    await expect(skyHud(page).getByRole('button', { name: 'Terminal' })).toBeFocused()
    await expect(skyHud(page)).toHaveAttribute('data-journey', 'sky')
    await expect(page).toHaveURL(/\/sky$/)
    // The terminal's own step is gone again.
    await expect.poll(() => step(page)).toBe(false)
    await open(page)
    await run(page, 'date')
    await expect(lastBlock(page)).toContainText(/FOR\s*Madrid, now/)
    await page.keyboard.press('Escape')
    await expect(terminal(page)).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expectHill(page)
  })

  test('over an open card, which closes first', async ({ page }) => {
    test.slow() // a landing under software WebGL
    await fly(page)
    await page.keyboard.press('Escape')
    await openByTerminal(page, 'about', '› AUTOPILOT ENGAGED')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed', { timeout: 60_000 })
    await expect(page).toHaveURL(/\/about$/)
    await openByTerminal(page, 'sky', '› AUTOPILOT ENGAGED')
    await expectSky(page)
  })

  test('over a plain page: the plain page', async ({ page }) => {
    await openHill(page)
    await page.locator('main a[href="/about"]').first().click()
    await expect(page).toHaveURL(/\/about$/)
    await openByTerminal(page, 'sky', '› OPENING /sky')
    await expect(heading(page)).toBeFocused()
    await expect(page).toHaveURL(/\/sky$/)
    await expect(skyHud(page)).toHaveCount(0)
  })

  test('from the sky to a place, and Back to the sky', async ({ page }) => {
    test.slow()
    await openHill(page)
    await goIn(page)
    await openByTerminal(page, 'about', '› AUTOPILOT ENGAGED')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed', { timeout: 60_000 })
    // The card's entry, the flight's, then the sky's.
    await page.goBack()
    await expect(page).toHaveURL(/\/system$/)
    await page.goBack()
    await expectSky(page)
    await page.keyboard.press('Escape')
    await expectHill(page)
  })
})
