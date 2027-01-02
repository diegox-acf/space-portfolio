import type { Page } from '@playwright/test'
import { destinations } from '../../../src/lib/destinations.ts'
import { choose } from './menu.ts'
import type { ThreeReader } from './three-hook.ts'
import type { Touch } from './touch.ts'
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
  // CI has no GPU: a flight and a landing are about 300 frames, each of which can take 200 ms.
  timeout = process.env.CI ? 90_000 : 30_000,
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

/** Laptop windows with little room: at 400 % zoom, and low ones in which a panel could reach the bar. */
export const SMALL_WINDOWS = [
  [320, 200],
  [320, 256],
  [360, 225],
  [320, 400],
  [480, 360],
  [700, 300],
] as const

/** Opens the autopilot's list if it is closed: the first flight opens it, but not on a phone (FL15). */
export async function unfoldAutopilot(page: Page): Promise<void> {
  if ((await flightHud(page).getAttribute('data-autopilot')) === 'closed')
    await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
  await expect(flightHud(page)).toHaveAttribute('data-autopilot', 'open')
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

/** Goes to a place by pressing it: a click, or a finger's two taps (FR-015). */
export async function goByPressing(page: Page, id: string, touch: Touch | null): Promise<void> {
  const at = await labelCentre(page, id)
  if (!touch) await page.mouse.click(at.x, at.y)
  else {
    await touch.tap(at)
    await page.clock.runFor(50)
    await expect(flightHud(page)).toHaveAttribute('data-hover', id)
    await touch.tap(await labelCentre(page, id))
  }
  await expect(flightHud(page)).toHaveAttribute('data-target', id)
}

/** Opens the autopilot if it is closed, and picks a destination in it (opening its group). */
export async function pickInAutopilot(page: Page, id: string): Promise<void> {
  const entry = destinations.find((d) => d.id === id)
  if (!entry) throw new Error(`No destination ${id}`)
  await unfoldAutopilot(page)
  const item = page.locator('.autopilot').getByRole('menuitem', { name: entry.name, exact: true })
  if (!(await item.isVisible()))
    await page.getByRole('menuitem', { name: new RegExp(`^${entry.group}`) }).click()
  await item.click()
}

/** The card of `id` is open, its page's address is in the bar, and the card has the focus. */
export async function expectLanded(page: Page, id: string): Promise<void> {
  await stepUntilAttr(page, 'data-journey', 'landed')
  await expect(flightHud(page)).toHaveAttribute('data-at', id)
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page).toHaveURL((url) => url.pathname === id)
}

/** Flies to a destination by autopilot, which lands by itself (D-089). */
export async function landAt(page: Page, id: string): Promise<void> {
  await pickInAutopilot(page, id)
  await expectLanded(page, id)
}

/** After a take-off was asked for: back beside the destination, with its prompt, at /system. */
export async function expectAirborne(page: Page, id: string): Promise<void> {
  await stepUntilAttr(page, 'data-journey', 'approaching')
  await expect(flightHud(page)).toHaveAttribute('data-in-range', id)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page).toHaveURL(/\/system$/)
}

/** What the browser logs for the file `parkOnMap` holds back; tests that use it allow it. */
export const HELD_BACK = /net::ERR_FAILED/

/**
 * Pauses the flight on the plain map at /system. The only way there from the flight is the notice of a
 * terminal that didn't load (feature 005's overlay.md), so the terminal's code is held back.
 */
export async function parkOnMap(page: Page): Promise<void> {
  const chunks = '**/_next/static/chunks/*.js'
  await page.route(chunks, async (route) => {
    const response = await route.fetch()
    if ((await response.text()).includes('sp:terminal-entry')) await route.abort()
    else await route.fulfill({ response })
  })
  await choose(page, 'Terminal')
  await page.getByRole('link', { name: 'Open the map' }).click()
  await expect(page.locator('.universe-layer')).toHaveAttribute('data-journey', 'parked', {
    timeout: 15_000,
  })
  await page.unroute(chunks)
}

/** In free flight beside the black hole, facing it, with the prompt (feature 006). */
export async function besideTheHole(page: Page, options?: { reduce?: boolean }) {
  await flyPaused(page, options)
  await landAt(page, '/dev/null')
  await page.keyboard.press('Escape')
  await expectAirborne(page, '/dev/null')
  await page.locator('#flight-area').focus()
}

/** Thrusts at the hole until it has the ship. */
export async function flyIntoTheHole(page: Page) {
  await page.keyboard.down('w')
  await stepUntilAttr(page, 'data-falling', '')
}

/** Turns the ship by keys until it heads that way (radians, read again as it turns). */
export async function face(page: Page, three: ThreeReader, heading: () => number, near = 0.12) {
  for (let i = 0; i < 60; i++) {
    const off = heading() - (await three.transform('ship'))!.heading
    const turn = Math.atan2(Math.sin(off), Math.cos(off))
    if (Math.abs(turn) < near) return
    const key = turn > 0 ? 'a' : 'd'
    await page.keyboard.down(key)
    await page.clock.runFor(Math.abs(turn) > 0.6 ? 200 : 50)
    await page.keyboard.up(key)
  }
  throw new Error('The ship never faced that way')
}
