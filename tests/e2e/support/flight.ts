import type { Page } from '@playwright/test'
import { expect, flightHud, launch, skipWarp, waitForUniverse } from './universe.ts'

// Shared by the flight specs (feature 003): open the hero with a paused clock, then fly in.

/** Loads the hero, pauses the clock, launches and skips the warp: the visitor is flying. */
export async function flyPaused(page: Page, { reduce = false } = {}): Promise<void> {
  if (reduce) await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install({ time: 0 })
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
  for (let attempt = 1; ; attempt++) {
    try {
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 100 * attempt)
      break
    } catch (error) {
      if (attempt >= 5 || !String(error).includes('fast-forward to the past')) throw error
    }
  }
  await launch(page)
  await skipWarp(page)
  for (let i = 0; i < 80; i++) {
    if (
      (await flightHud(page)
        .getAttribute('data-journey')
        .catch(() => null)) === 'flying'
    )
      break
    await page.clock.runFor(100)
  }
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying')
}

/** Closes the autopilot if it is open (the first flight opens it), focus back on the flight area. */
export async function foldAutopilot(page: Page): Promise<void> {
  if ((await flightHud(page).getAttribute('data-autopilot')) === 'open')
    await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
  await expect(flightHud(page)).toHaveAttribute('data-autopilot', 'closed')
  await page.locator('#flight-area').focus()
}
