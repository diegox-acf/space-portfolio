import type { Page } from '@playwright/test'
import { expect, flightHud, launch, skipWarp, TEST_DATE, waitForUniverse } from './universe.ts'

// Shared by the flight specs (feature 003): pause the fake clock, step it until the flight reaches
// a state (bounded by real time, since downloads and frames run in real time), and fly in.

/** Pauses the installed fake clock just ahead of now; retries when the page was too busy. */
export async function pauseClock(page: Page): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 100 * attempt)
      return
    } catch (error) {
      if (attempt >= 8 || !String(error).includes('fast-forward to the past')) throw error
    }
  }
}

/**
 * Steps the paused clock by 100 ms at a time until the HUD's attribute `name` is `value` (null:
 * absent). Bounded by real time, not fake time: the System chunk and the frames run in real time.
 */
export async function stepUntilAttr(
  page: Page,
  name: string,
  value: string | RegExp | null,
  timeout = 30_000,
): Promise<void> {
  await expect
    .poll(
      async () => {
        const now = await flightHud(page)
          .getAttribute(name, { timeout: 500 })
          .catch(() => undefined)
        const done = value instanceof RegExp ? now != null && value.test(now) : now === value
        if (!done) await page.clock.runFor(100)
        return done
      },
      { timeout, intervals: [0] },
    )
    .toBe(true)
}

/** Loads the hero, pauses the clock, launches and skips the warp: the visitor is flying. */
export async function flyPaused(
  page: Page,
  { reduce = false, date = TEST_DATE } = {},
): Promise<void> {
  if (reduce) await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install({ time: date })
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
  await pauseClock(page)
  await launch(page)
  await skipWarp(page)
  await stepUntilAttr(page, 'data-journey', 'flying')
  // The /system push has committed (Back and the Observatory button rely on it).
  await expect(page).toHaveURL(/\/system$/)
}

/** Closes the autopilot if it is open (the first flight opens it), focus back on the flight area. */
export async function foldAutopilot(page: Page): Promise<void> {
  if ((await flightHud(page).getAttribute('data-autopilot')) === 'open')
    await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
  await expect(flightHud(page)).toHaveAttribute('data-autopilot', 'closed')
  await page.locator('#flight-area').focus()
}

/** A place's label centre on screen (the scene places labels each frame). */
export async function labelCentre(page: Page, id: string) {
  await page.clock.runFor(50)
  const box = await page.locator(`.flight-label[data-dest="${id}"]`).boundingBox()
  expect(box, `label for ${id}`).not.toBeNull()
  return { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 }
}
