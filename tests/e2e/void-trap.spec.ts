import type { Page } from '@playwright/test'
import { LAYOUT } from '../../src/universe/system/layout.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import {
  expectAirborne,
  expectLanded,
  flyPaused,
  landAt,
  pickInAutopilot,
  stepUntilAttr,
} from './support/flight.ts'
import { open, poweredOff, send } from './support/terminal.ts'
import { expect, flightHud, test } from './support/universe.ts'

// Feature 006, US3: the gravity trap (contracts/trap.md, quickstart 20 to 25 and 28).
const VOID = '/dev/null'
const warning = (page: Page) => page.locator('.void-warning')
const words = (page: Page) => page.locator('.void-caught')
const note = (page: Page) => page.locator('.camera-note')
const said = (page: Page) => page.locator('#announcer')
const now = (page: Page) => page.evaluate(() => performance.now())
const out = ({ x, z }: { x: number; z: number }) => Math.hypot(x, z)

/** In free flight beside the hole, facing it, with the prompt. */
async function besideTheHole(page: Page, options?: { reduce?: boolean }) {
  await flyPaused(page, options)
  await landAt(page, VOID)
  await page.keyboard.press('Escape')
  await expectAirborne(page, VOID)
  await page.locator('#flight-area').focus()
}

/** Thrusts at the hole until it has the ship. */
async function flyIn(page: Page) {
  await page.keyboard.down('w')
  await stepUntilAttr(page, 'data-falling', '')
}

test('prompt, warning, S2, and back beside Earth with a note; controls don’t help (quickstart 20, 21)', async ({
  page,
  three,
}) => {
  test.slow()
  await besideTheHole(page)
  const address = page.url()
  const steps = await page.evaluate(() => history.length)
  await expect(page.locator('.land-prompt button')).toBeVisible()
  await flyIn(page)
  const began = await now(page)
  await expect(warning(page)).toHaveText('Too close! Only the autopilot gets you out')
  await expect(page.locator('.land-prompt button')).toHaveCount(0)
  await page.clock.runFor(100)
  await expect(said(page)).toHaveText('Too close! Only the autopilot gets you out.')

  // Away from it, at full boost: it only gets nearer.
  await page.keyboard.up('w')
  await page.keyboard.down('Shift')
  await page.keyboard.down('s')
  await page.keyboard.down('a')
  let last = out((await three.transform('ship'))!)
  for (let i = 0; i < 5; i++) {
    await page.clock.runFor(300)
    const next = out((await three.transform('ship'))!)
    expect(next).toBeLessThan(last)
    last = next
  }
  await stepUntilAttr(page, 'data-journey', 'trapped')
  const fell = (await now(page)) - began
  expect(fell).toBeGreaterThan(2800)
  expect(fell).toBeLessThan(5200)
  await expect(warning(page)).toHaveCount(0)
  await expect(page.locator('#flight-area')).toBeHidden()

  await stepUntilAttr(page, 'data-area', 'system')
  await expect(words(page)).toBeVisible()
  await expect(words(page)).toHaveText('garbage-collected')
  await stepUntilAttr(page, 'data-journey', 'flying')
  await expect(words(page)).toHaveCount(0)
  expect((await now(page)) - began - fell).toBeLessThan(3000)
  await expect(note(page)).toHaveText('You were freed from memory. Try the autopilot.')
  await expect(page.locator('#flight-area')).toBeFocused()
  await page.clock.runFor(100)
  await expect(said(page)).toHaveText(
    'Garbage-collected. You were freed from memory. Back beside Earth. Try the autopilot.',
  )
  // The keys held through it let go: the ship stands where every flight starts.
  const home = (await three.transform('ship'))!
  await page.clock.runFor(1000)
  const still = (await three.transform('ship'))!
  expect(Math.hypot(still.x - home.x, still.z - home.z)).toBeLessThan(0.05)
  await page.clock.runFor(motion.trap.note)
  await expect(note(page)).toHaveCount(0)

  // No change of address or history; Back leads where it did.
  expect(page.url()).toBe(address)
  expect(await page.evaluate(() => history.length)).toBe(steps)
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
  await stepUntilAttr(page, 'data-journey', 'returning')
})

test('the autopilot frees it: home, or to the hole’s own orbit (quickstart 22)', async ({
  page,
}) => {
  test.slow()
  await besideTheHole(page)
  await flyIn(page)
  await page.keyboard.up('w')
  await page.clock.runFor(1200)
  await page.keyboard.press('f')
  await expect(flightHud(page)).toHaveAttribute('data-autopilot', 'open')
  await pickInAutopilot(page, VOID)
  await expect(flightHud(page)).not.toHaveAttribute('data-falling')
  await expect(warning(page)).toHaveCount(0)
  await expectLanded(page, VOID)

  await page.keyboard.press('Escape')
  await expectAirborne(page, VOID)
  await page.locator('#flight-area').focus()
  await flyIn(page)
  await page.keyboard.up('w')
  await page.clock.runFor(1500)
  await pickInAutopilot(page, '/contact')
  await expect(flightHud(page)).not.toHaveAttribute('data-falling')
  await expectLanded(page, '/contact')
})

test('a finger that steers in falls the same way, and the Autopilot button gets it out (quickstart 22)', async ({
  page,
  isMobile,
  touch,
}) => {
  test.skip(!isMobile, 'a phone')
  test.slow()
  await besideTheHole(page)
  const { width, height } = page.viewportSize()!
  const ahead = { x: width / 2, y: height * 0.36 }
  await touch.start([ahead])
  await stepUntilAttr(page, 'data-falling', '')
  await touch.end()
  const box = (await warning(page).boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(width)
  await page.getByRole('button', { name: 'Autopilot', exact: true }).tap()
  await pickInAutopilot(page, VOID)
  await expectLanded(page, VOID)
})

test('letting go short of it: the ship stops, and nothing pulls (quickstart 23)', async ({
  page,
  three,
}) => {
  test.slow()
  await besideTheHole(page)
  await page.keyboard.down('w')
  await page.clock.runFor(500)
  await page.keyboard.up('w')
  await page.clock.runFor(9000)
  await expect(flightHud(page)).not.toHaveAttribute('data-falling')
  expect(out((await three.transform('ship'))!)).toBeGreaterThan(LAYOUT.void.ring - 0.01)
  await expect(warning(page)).toHaveCount(0)
})

test('the terminal holds the fall, and it goes on afterwards (quickstart 25)', async ({
  page,
  three,
}) => {
  test.slow()
  await besideTheHole(page)
  await flyIn(page)
  await page.keyboard.up('w')
  await page.clock.runFor(500)
  await open(page)
  // It holds once the console has come on.
  await page.clock.runFor(1500)
  const held = (await three.transform('ship'))!
  await page.clock.runFor(4000)
  expect((await three.transform('ship'))!).toEqual(held)
  await send(page, 'exit')
  await poweredOff(page)
  await expect(warning(page)).toBeVisible()
  await stepUntilAttr(page, 'data-journey', 'trapped')
})

test('Back during S2 is carried out once it has opened', async ({ page }) => {
  test.slow()
  await besideTheHole(page)
  await flyIn(page)
  await stepUntilAttr(page, 'data-journey', 'trapped')
  await page.keyboard.up('w')
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'trapped')
  await page.clock.resume()
  await expect(page.locator('.universe-layer')).toHaveAttribute('data-journey', 'hero', {
    timeout: 30_000,
  })
  await expect(page.locator('#hero-name')).toBeFocused()
})

test('reduced motion: fades, no stretch (quickstart 28)', async ({ page, three }) => {
  test.slow()
  await besideTheHole(page, { reduce: true })
  await flyIn(page)
  await page.keyboard.up('w')
  await stepUntilAttr(page, 'data-journey', 'trapped')
  const began = await now(page)
  await stepUntilAttr(page, 'data-area', 'system')
  expect((await now(page)) - began).toBeLessThanOrEqual(400)
  await expect(words(page)).toBeVisible()
  await stepUntilAttr(page, 'data-journey', 'flying')
  expect((await now(page)) - began).toBeLessThan(1500)
  expect(await three.transform('ship')).not.toBeNull()
})
