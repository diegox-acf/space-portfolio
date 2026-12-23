import { expect, flightHud, test, waitForUniverse } from './support/universe.ts'
import { flyPaused } from './support/flight.ts'

// US4: Continue flight (FR-032; contracts/flight-routes.md rule 2; quickstart 14).

test('after reaching a destination, Continue flight crossfades in and flies there', async ({
  page,
  three,
}) => {
  await flyPaused(page)
  // The first flight opens the autopilot: fly to Contact and wait for the arrival.
  await page.getByRole('menuitem', { name: 'Contact' }).click()
  for (let i = 0; i < 60; i++) {
    if ((await flightHud(page).getAttribute('data-in-range')) === '/contact') break
    await page.clock.runFor(100)
  }
  await expect(flightHud(page)).toHaveAttribute('data-in-range', '/contact')
  expect(await page.evaluate(() => localStorage.getItem('sp:last'))).toBe('/contact')

  // A new visit to the hero offers Continue flight beside Launch (the clock runs again).
  await page.clock.resume()
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  const go = page.getByRole('button', { name: 'Continue flight' })
  await expect(go).toBeVisible()
  await go.click()
  // A crossfade, not the warp: no warp phase with streaks, straight to the system.
  await expect(page).toHaveURL(/\/system$/, { timeout: 10_000 })
  await expect(flightHud(page)).toHaveAttribute('data-journey', /flying|approaching/, {
    timeout: 10_000,
  })
  // The autopilot flies to Contact and arrives in range.
  await expect(flightHud(page)).toHaveAttribute('data-in-range', '/contact', { timeout: 10_000 })
  const ship = (await three.transform('ship'))!
  expect(Number.isFinite(ship.x)).toBe(true)
  // Rule 2 adds one history entry: Back returns to the hero.
  await page.goBack()
  await expect(page).toHaveURL(/\/$/, { timeout: 10_000 })
  await expect(page.getByRole('button', { name: /Launch/ })).toBeVisible({ timeout: 10_000 })
})

test('nothing remembered, or a stale value: no Continue flight', async ({ page }) => {
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(page.getByRole('button', { name: /Launch/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continue flight' })).toHaveCount(0)

  await page.evaluate(() => localStorage.setItem('sp:last', '/projects/gone'))
  await page.reload()
  await waitForUniverse(page, 'ready')
  await expect(page.getByRole('button', { name: /Launch/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continue flight' })).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('sp:last'))).toBeNull()
})

test('a 360 × 640 phone: the four buttons never cover the tagline', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a phone size')
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('sp:last', '/contact'))
  await page.reload()
  await waitForUniverse(page, 'ready')
  await expect(page.getByRole('button', { name: 'Continue flight' })).toBeVisible()
  const tagline = (await page.locator('.hero .tagline').boundingBox())!
  const actions = (await page.locator('.hero-actions').boundingBox())!
  expect(actions.y).toBeGreaterThanOrEqual(tagline.y + tagline.height - 1)
})
