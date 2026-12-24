import type { Page } from '@playwright/test'
import {
  expect,
  flightHud,
  flyIn,
  launch,
  TEST_DATE,
  test,
  waitForUniverse,
} from './support/universe.ts'
import { pauseClock } from './support/flight.ts'

// US1: flight and the address (contracts/flight-routes.md, D-075).
const layer = (page: Page) => page.locator('.universe-layer')
const hero = (page: Page) => page.locator('#hero-name')

async function openHero(page: Page) {
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
}

/** The hero is back: on /, the sections below it, focus on its h1, nothing inert. */
async function expectHero(page: Page) {
  await expect(page).toHaveURL(/\/$/)
  await expect(layer(page)).toHaveAttribute('data-scene', 'observatory', { timeout: 15_000 })
  await expect(layer(page)).toHaveAttribute('data-journey', 'hero', { timeout: 15_000 })
  await expect(flightHud(page)).toHaveCount(0)
  await expect(hero(page)).toBeFocused()
  await expect(page.locator('#about')).toBeAttached()
  await expect(page.locator('#main')).toHaveJSProperty('inert', false)
  await expect(page.locator('html')).not.toHaveAttribute('data-flight')
}

test('rule 3: the Observatory button goes back to the hero', async ({ page }) => {
  await openHero(page)
  await flyIn(page)
  await expect(page).toHaveURL(/\/system$/)
  await page.getByRole('button', { name: 'Observatory' }).click()
  await expectHero(page)
  await expect(page.locator('#announcer')).toHaveText('Observatory.')
})

test('rule 4: Back from the flight plays the return', async ({ page }) => {
  await openHero(page)
  await flyIn(page)
  await page.goBack()
  await expectHero(page)
})

test("Forward after a return shows the plain map, it doesn't relaunch", async ({ page }) => {
  await openHero(page)
  await flyIn(page)
  await page.getByRole('button', { name: 'Observatory' }).click()
  await expectHero(page)
  await page.goForward()
  await expect(page).toHaveURL(/\/system$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Map' })).toBeVisible()
  await expect(flightHud(page)).toHaveCount(0)
  await expect(layer(page)).toBeHidden()
})

test('rule 9: a first load of /system is the plain map', async ({ page }) => {
  await page.goto('/system')
  await expect(page.getByRole('heading', { level: 1, name: 'Map' })).toBeVisible()
  await expect(flightHud(page)).toHaveCount(0)
})

test('rules 6 and 8: Terminal parks the flight on the plain map; home brings the hero', async ({
  page,
}) => {
  await openHero(page)
  await flyIn(page)
  await page.getByRole('button', { name: 'Terminal' }).click()
  await expect(layer(page)).toHaveAttribute('data-journey', 'parked')
  await expect(layer(page)).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: 'Map' })).toBeVisible()
  await expect(page.locator('#main')).toHaveJSProperty('inert', false)
  await expect(page).toHaveURL(/\/system$/)
  await page.locator('.home-link').click()
  await expectHero(page)
})

test('rule 7: Back to /system while parked resumes the flight', async ({ page }) => {
  await openHero(page)
  await flyIn(page)
  await page.getByRole('button', { name: 'Terminal' }).click()
  await expect(layer(page)).toHaveAttribute('data-journey', 'parked')
  // A link from the plain map, then Back to /system: the flight shows again.
  await page.getByRole('link', { name: 'About' }).first().click()
  await expect(page).toHaveURL(/\/about$/)
  await page.goBack()
  await expect(page).toHaveURL(/\/system$/)
  // Flying, or already near the innermost planet, which orbits on while the ship waits.
  await expect(flightHud(page)).toHaveAttribute('data-journey', /flying|approaching/)
  await expect(layer(page)).toBeVisible()
  await expect(page.locator('#flight-area')).toBeFocused()
})

test('Back during a warp ends on the hero', async ({ page }) => {
  await page.clock.install({ time: TEST_DATE })
  await openHero(page)
  await pauseClock(page)
  await launch(page)
  await page.clock.runFor(500)
  await expect(page).toHaveURL(/\/system$/)
  await page.goBack()
  // Stepped until the return has played, bounded by real time.
  await expect
    .poll(
      async () => {
        const at = await layer(page).getAttribute('data-journey')
        if (at !== 'hero') await page.clock.runFor(100)
        return at
      },
      { timeout: 30_000, intervals: [0] },
    )
    .toBe('hero')
  await page.clock.resume()
  await expectHero(page)
})

test('the plain page is inert only while flying', async ({ page }) => {
  await openHero(page)
  await expect(page.locator('#main')).toHaveJSProperty('inert', false)
  await flyIn(page)
  await expect(page.locator('#main')).toHaveJSProperty('inert', true)
  await expect(page.locator('body > header')).toHaveJSProperty('inert', true)
  await expect(page.getByRole('link', { name: 'Skip to flight' })).toHaveAttribute(
    'href',
    '#flight-area',
  )
  await page.getByRole('button', { name: 'Observatory' }).click()
  await expectHero(page)
  await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main')
})

test('Back before the swap point skips the push and ends on the hero', async ({ page }) => {
  // The warp, the System's download and reveal, the push to / and the return all run in real time.
  test.slow()
  await page.clock.install({ time: TEST_DATE })
  await openHero(page)
  // History: …, /about, / (the universe started on the hero and stays mounted).
  await page.getByRole('link', { name: 'About' }).first().click()
  await expect(page).toHaveURL(/\/about$/)
  await page.locator('.home-link').click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
  await pauseClock(page)
  await launch(page)
  await page.clock.runFor(50)
  await page.goBack()
  await expect(page).toHaveURL(/\/about$/)
  await page.clock.resume()
  // The warp finishes, the push is skipped, then the app goes to / and plays the return.
  await expect(page).toHaveURL(/\/$/, { timeout: 30_000 })
  await expectHero(page)
})

test('the Observatory button twice goes back only once', async ({ page }) => {
  await openHero(page)
  await flyIn(page)
  const home = page.getByRole('button', { name: 'Observatory' })
  await home.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter').catch(() => {})
  await expectHero(page)
  expect(new URL(page.url()).pathname).toBe('/')
})
