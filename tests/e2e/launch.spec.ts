import type { Page } from '@playwright/test'
import { destinations } from '../../src/lib/destinations.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import {
  expect,
  flightHud,
  launch,
  readManifest,
  skipWarp,
  test,
  waitForUniverse,
} from './support/universe.ts'

// US1: Launch plays the S1 warp into the System (FR-001 to FR-008, SC-001; contracts/flight-dom.md).
const layer = (page: Page) => page.locator('.universe-layer')

/** Loads the hero with the clock running, then pauses it so the test steps time itself. */
async function openHero(page: Page) {
  await page.clock.install({ time: 0 })
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
  for (let attempt = 1; ; attempt++) {
    try {
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 100 * attempt)
      return
    } catch (error) {
      if (attempt >= 5 || !String(error).includes('fast-forward to the past')) throw error
    }
  }
}

/** Steps the fake clock until the HUD reports `phase` (the hold waits for real downloads). */
async function stepUntil(page: Page, phase: string, limit = 60) {
  for (let i = 0; i < limit; i++) {
    if (
      (await flightHud(page)
        .getAttribute('data-journey')
        .catch(() => null)) === phase
    )
      return
    await page.clock.runFor(100)
  }
  await expect(flightHud(page)).toHaveAttribute('data-journey', phase)
}

test('Launch plays the warp: /system behind the cover, then the System, focus on the flight area', async ({
  page,
}) => {
  await openHero(page)
  await launch(page)
  await expect(layer(page)).toHaveAttribute('data-journey', 'warping')
  // Before the swap point the address is still the hero's.
  expect(new URL(page.url()).pathname).toBe('/')
  await page.clock.runFor(motion.duration.warp * motion.warp.swap + 100)
  await expect(page).toHaveURL(/\/system$/)
  await expect(layer(page)).toHaveAttribute('data-scene', 'system')
  await stepUntil(page, 'flying')
  await expect(page.locator('#flight-area')).toBeFocused()
  // The first flight opens the autopilot (FR-020).
  await expect(flightHud(page)).toHaveAttribute('data-autopilot', 'open')
  await expect(page.locator('#main')).toHaveJSProperty('inert', true)
  await expect(page.locator('#announcer')).toContainText('Solar system')
})

for (const how of ['Escape', 'Space', 'click'] as const) {
  test(`${how} skips the warp within 100 ms (SC-001)`, async ({ page, isMobile }) => {
    test.skip(isMobile && how !== 'click', 'phones skip with a tap')
    await openHero(page)
    await launch(page)
    await page.clock.runFor(50)
    if (how === 'click') await page.mouse.click(40, 400)
    else await page.keyboard.press(how)
    await page.clock.runFor(100)
    await expect(layer(page)).toHaveAttribute('data-scene', 'system')
    await stepUntil(page, 'flying')
  })
}

test('a tap skips the warp on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone only')
  await openHero(page)
  await launch(page)
  await page.clock.runFor(50)
  await page.touchscreen.tap(40, 400)
  await page.clock.runFor(100)
  await expect(layer(page)).toHaveAttribute('data-scene', 'system')
})

test('reduced motion crossfades in 250 ms instead of the streaks', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openHero(page)
  await launch(page)
  await page.clock.runFor(motion.duration.reduced / 2 + 20)
  await expect(layer(page)).toHaveAttribute('data-scene', 'system')
  await stepUntil(page, 'flying')
  // The reveal waits for the System's first frame, and focus moves to the flight area.
  await expect(page.locator('#flight-area')).toBeFocused()
})

test('one label per destination, from the content', async ({ page }) => {
  await openHero(page)
  await launch(page)
  await skipWarp(page)
  await stepUntil(page, 'flying')
  const dests = await page
    .locator('.flight-labels [data-dest]')
    .evaluateAll((labels) => labels.map((label) => label.getAttribute('data-dest')))
  for (const entry of destinations) expect(dests).toContain(entry.id)
  expect(new Set(dests).size).toBe(dests.length)
})

test('a second Launch while the warp runs adds nothing', async ({ page }) => {
  await openHero(page)
  const before = await page.evaluate(() => history.length)
  await launch(page)
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.launch')?.click())
  await page.clock.runFor(motion.duration.warp)
  await stepUntil(page, 'flying')
  expect(await page.evaluate(() => history.length)).toBe(before + 1)
})

test('a slow System download: the streaks hold until it is ready, then the reveal (FR-003)', async ({
  page,
  request,
}) => {
  const manifest = await readManifest(request)
  const files = new Set((manifest.system?.files ?? []).map((file) => file.path))
  expect(files.size).toBeGreaterThan(0)
  // Hold the System's files back until the test lets them through.
  let release!: () => void
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route(
    (url) => files.has(url.pathname),
    async (route) => {
      await held
      await route.continue()
    },
  )
  await openHero(page)
  await launch(page)
  // Well past the warp's whole length, it still holds: no System yet.
  await page.clock.runFor(motion.duration.warp + 1000)
  await expect(layer(page)).toHaveAttribute('data-journey', 'warping')
  release()
  await stepUntil(page, 'flying', 100)
  await expect(layer(page)).toHaveAttribute('data-scene', 'system')
})
