import { knob } from './support/touch.ts'
import type { Page } from '@playwright/test'
import { destinations } from '../../src/lib/destinations.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import { expect, flightHud, test } from './support/universe.ts'
import {
  expectAirborne,
  expectLanded,
  flyPaused,
  goByPressing,
  landAt,
  SMALL_WINDOWS,
  stepUntilAttr,
  unfoldAutopilot,
} from './support/flight.ts'

// The autopilot (feature 003 FR-020 to FR-028, D-077; contracts/flight-dom.md › Autopilot), which
// lands by itself since feature 004 (D-089).
const menu = (page: Page) => page.getByRole('menu', { name: 'Autopilot' })
const first = (group: string) => destinations.find((d) => d.group === group)!
const project = first('Projects')

/** Steps the clock at most `limit` × 100 ms of fake time for the HUD to reach `name="value"`
 *  (a timing check: the arrival must come within that much flight time). */
async function arriveWithin(page: Page, name: string, value: string | null, limit: number) {
  for (let i = 0; i < limit; i++) {
    if ((await flightHud(page).getAttribute(name)) === value) return
    await page.clock.runFor(100)
  }
  if (value === null) await expect(flightHud(page)).not.toHaveAttribute(name)
  else await expect(flightHud(page)).toHaveAttribute(name, value)
}

test('every destination is at most two choices away once the menu is open (FR-024)', async ({
  page,
  isMobile,
}) => {
  await flyPaused(page)
  await unfoldAutopilot(page)
  await expect(menu(page)).toBeVisible()
  const top = menu(page).locator(':scope > li > [role="menuitem"]')
  const names = new Set<string>()
  for (const item of await top.all()) {
    if ((await item.getAttribute('aria-haspopup')) === 'menu') {
      const label = (await item.textContent())!.replace('▸', '').trim()
      for (const sub of await page
        .getByRole('menu', { name: label, includeHidden: true })
        .locator('[role="menuitem"]')
        .all())
        names.add((await sub.textContent())!.trim())
    } else names.add((await item.textContent())!.trim())
  }
  // The last entry is tonight's sky, which isn't a place to land (feature 009, K11).
  expect([...names].at(-1)).toBe('Tonight’s sky')
  if (!isMobile)
    expect(await page.locator('.autopilot').evaluate((e) => e.scrollHeight - e.clientHeight)).toBe(
      0,
    )
  expect([...names].slice(0, -1).sort()).toEqual(destinations.map((d) => d.name).sort())
})

test('in a small window, as at 400 % zoom, the open list leaves the bar free, so its button closes it (WCAG 1.4.10)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'browser zoom on a laptop window')
  test.slow() // a flight under software WebGL
  await flyPaused(page)
  const button = page.getByRole('button', { name: 'Autopilot', exact: true })
  for (const [width, height] of SMALL_WINDOWS) {
    await test.step(`${width} × ${height}`, async () => {
      await page.setViewportSize({ width, height })
      await page.clock.runFor(200)
      await expect(menu(page)).toBeVisible()
      const top = (await page.locator('.autopilot').boundingBox())!.y
      const bar = await page
        .locator('.flight-bar button')
        .evaluateAll((all) => Math.max(...all.map((b) => b.getBoundingClientRect().bottom)))
      expect(top, 'the list starts under the bar').toBeGreaterThanOrEqual(bar)
      // The last entry is in reach, and so is the first again.
      await button.click({ timeout: 5000 })
      await expect(menu(page)).toHaveCount(0)
      await button.click({ timeout: 5000 })
      await page.keyboard.press('End')
      const last = page.getByRole('menuitem', { name: 'Tonight’s sky' })
      await expect(last).toBeFocused()
      await expect(last).toBeInViewport({ ratio: 0.9 })
      await page.keyboard.press('Home')
      await expect(page.getByRole('menuitem', { name: 'About' })).toBeInViewport({ ratio: 0.9 })
    })
  }
})

test('by mouse: a grouped destination in two clicks, 2–3 s on the dotted path, then the landing', async ({
  page,
  three,
}) => {
  test.slow() // many frames stepped under software WebGL
  await flyPaused(page)
  await unfoldAutopilot(page)
  await page.getByRole('menuitem', { name: /Projects/ }).click()
  await page.getByRole('menuitem', { name: project.name }).click()
  await expect(flightHud(page)).toHaveAttribute('data-target', project.id)
  await page.clock.runFor(150)
  await expect(page.locator('#announcer')).toHaveText(`Autopilot: flying to ${project.name}.`)
  await expect(page.locator('#flight-area')).toBeFocused()
  await page.clock.runFor(300)
  expect((await three.transform('autopilot-path'))?.visible).toBe(true)
  await page.clock.runFor(motion.autopilot.min * 1000 - 500)
  await expect(flightHud(page)).toHaveAttribute('data-target', project.id)
  await arriveWithin(page, 'data-target', null, 12)
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'landing')
  await expect(flightHud(page)).toHaveAttribute('data-at', project.id)
  // The announcer writes on a zero timeout: let it fire.
  await page.clock.runFor(50)
  await expect(page.locator('#announcer')).toHaveText(`Landing at ${project.name}`)
  expect((await three.transform('autopilot-path'))?.visible).toBe(false)
  await expectLanded(page, project.id)
  await page.keyboard.press('Escape')
  await expectAirborne(page, project.id)
  // The ship keeps pace with the orbiting planet, so the prompt never expires on its own (D-083):
  // longer than the 4–7 s it used to last.
  await page.clock.runFor(8000)
  await expect(flightHud(page)).toHaveAttribute('data-in-range', project.id)
})

test("laptop: the prompt's Land (E) button lands by mouse (D-083)", async ({ page, isMobile }) => {
  test.skip(isMobile, 'the laptop prompt')
  test.slow()
  await flyPaused(page)
  await landAt(page, '/contact')
  await page.keyboard.press('Escape')
  await expectAirborne(page, '/contact')
  await page.getByRole('button', { name: 'Land (E)' }).click()
  await expectLanded(page, '/contact')
})

test('by keyboard only: F, the arrows and Enter land; Esc takes off, and E lands again', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'keyboard on a laptop')
  test.slow()
  await flyPaused(page)
  // The first flight opens the menu: F moves focus into it, Esc on the sky closes it (D-083).
  await page.keyboard.press('f')
  await expect(page.getByRole('menuitem', { name: 'About' })).toBeFocused()
  await page.locator('#flight-area').focus()
  await page.keyboard.press('Escape')
  await expect(flightHud(page)).toHaveAttribute('data-autopilot', 'closed')
  await page.keyboard.press('f')
  await expect(page.getByRole('menuitem', { name: 'About' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('menuitem', { name: project.name })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(flightHud(page)).toHaveAttribute('data-target', project.id)
  await expect(page.locator('#flight-area')).toBeFocused()
  await expectLanded(page, project.id)
  await expect(page.locator('#land-title')).toBeFocused()
  expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBeNull()
  await page.keyboard.press('Escape')
  await expectAirborne(page, project.id)
  // The landing began in the menu: its button has the focus again.
  await expect(page.getByRole('button', { name: 'Autopilot', exact: true })).toBeFocused()
  await page.locator('#flight-area').focus()
  await page.keyboard.press('e')
  await expectLanded(page, project.id)
  await page.keyboard.press('Escape')
  await expectAirborne(page, project.id)
  await expect(page.locator('#flight-area')).toBeFocused()
})

test('phone: the round Land button sits at the bottom right and lands', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'the Land button is the phone control')
  test.slow() // two landings stepped under software WebGL
  await flyPaused(page)
  await landAt(page, '/contact')
  await page.getByRole('button', { name: 'Take off' }).click()
  await expectAirborne(page, '/contact')
  const land = page.getByRole('button', { name: 'Land' })
  const box = (await land.boundingBox())!
  const size = page.viewportSize()!
  expect(box.width).toBeGreaterThanOrEqual(64)
  expect(box.x + box.width).toBeGreaterThan(size.width - 40)
  expect(box.y + box.height).toBeGreaterThan(size.height - 40)
  await land.click()
  await expectLanded(page, '/contact')
})

test('a click, or two quick taps, on a destination in view starts the autopilot (FR-015)', async ({
  page,
  isMobile,
  touch,
}) => {
  await flyPaused(page)
  if ((await flightHud(page).getAttribute('data-autopilot')) === 'open')
    await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
  await expect(flightHud(page)).toHaveAttribute('data-autopilot', 'closed')
  // Earth is ahead at the start.
  await goByPressing(page, '/contact', isMobile ? touch : null)
})

test('steering hands control back: a flight key or the joystick (D-077, FL6)', async ({
  page,
  isMobile,
  touch,
}) => {
  await flyPaused(page)
  await unfoldAutopilot(page)
  await page.getByRole('menuitem', { name: 'Contact' }).click()
  await expect(flightHud(page)).toHaveAttribute('data-target', '/contact')
  await page.clock.runFor(600)
  if (isMobile) {
    // A touch in the middle doesn't: only a push does.
    await touch.start([await knob(page, 0, 0)])
    await page.clock.runFor(100)
    await expect(flightHud(page)).toHaveAttribute('data-target', '/contact')
    await touch.move([await knob(page, 0, -1)])
    await page.clock.runFor(100)
    await touch.end()
  } else {
    await page.keyboard.down('w')
    await page.clock.runFor(100)
    await page.keyboard.up('w')
  }
  await expect(flightHud(page)).not.toHaveAttribute('data-target')
})

test('another destination picked mid-flight turns toward it from where the ship is', async ({
  page,
  three,
}) => {
  await flyPaused(page)
  await unfoldAutopilot(page)
  await page.getByRole('menuitem', { name: 'Now' }).click()
  await page.clock.runFor(800)
  const mid = await three.transform('ship')
  await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
  await page.getByRole('menuitem', { name: 'About' }).click()
  await expect(flightHud(page)).toHaveAttribute('data-target', '/about')
  await page.clock.runFor(50)
  const after = await three.transform('ship')
  expect(Math.hypot(after!.x - mid!.x, after!.z - mid!.z)).toBeLessThan(2)
  await stepUntilAttr(page, 'data-at', '/about')
})

test('reduced motion: a 250 ms cut, and turning it on mid-flight finishes as a cut', async ({
  page,
}) => {
  await flyPaused(page, { reduce: true })
  await unfoldAutopilot(page)
  await page.getByRole('menuitem', { name: 'Contact' }).click()
  await page.clock.runFor(motion.duration.reduced + 100)
  await expect(flightHud(page)).toHaveAttribute('data-at', '/contact')
  await expectLanded(page, '/contact')
  await page.keyboard.press('Escape')
  await expectAirborne(page, '/contact')
  await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.getByRole('menuitem', { name: 'Stack' }).click()
  await page.clock.runFor(500)
  await expect(flightHud(page)).toHaveAttribute('data-target', '/stack')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.runFor(motion.duration.reduced + 100)
  await expect(flightHud(page)).toHaveAttribute('data-at', '/stack')
})
