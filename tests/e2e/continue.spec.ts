import { expect, flightHud, test, waitForUniverse } from './support/universe.ts'
import { flyPaused, landAt } from './support/flight.ts'

// US4: Continue flight (FR-032; feature 004's contracts/routes.md rule 2).

test('after reaching a destination, Continue flight crossfades in, flies there and lands', async ({
  page,
  three,
}) => {
  // The second visit flies in real time: under software WebGL frames are slow (capped steps).
  test.slow()
  await flyPaused(page)
  // The first flight opens the autopilot: fly to Contact and wait for the arrival.
  await landAt(page, '/contact')
  expect(await page.evaluate(() => localStorage.getItem('sp:last'))).toBe('/contact')

  // A new visit to the hero offers Continue flight beside Launch (the clock runs again).
  await page.clock.resume()
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  const go = page.getByRole('button', { name: 'Continue flight' })
  await expect(go).toBeVisible()
  await go.click()
  // A crossfade, not the warp: no warp phase with streaks, straight to the system.
  await expect(page).toHaveURL(/\/system$/, { timeout: 30_000 })
  // The autopilot flies to Contact and lands: its card opens at its address.
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed', { timeout: 60_000 })
  await expect(page).toHaveURL(/\/contact$/)
  const ship = (await three.transform('ship'))!
  expect(Number.isFinite(ship.x)).toBe(true)
  // Rule 2 adds one history entry, the card another: take off, then Back returns to the hero.
  await page.getByRole('button', { name: 'Take off' }).click()
  await expect(page).toHaveURL(/\/system$/, { timeout: 30_000 })
  await page.goBack()
  await expect(page).toHaveURL(/\/$/, { timeout: 30_000 })
  await expect(page.getByRole('button', { name: /Launch/ })).toBeVisible({ timeout: 30_000 })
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

test('a 360 × 640 phone: Launch and Continue flight stand side by side, equally wide, clear of the tagline (FR-005)', async ({
  page,
  isMobile,
}) => {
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
  const [launch, go] = (await page
    .locator('.hero-actions button')
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().toJSON()))) as DOMRect[]
  expect(launch!.top).toBe(go!.top)
  expect(launch!.width).toBeCloseTo(go!.width, 0)
})
