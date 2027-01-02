import { knob } from './support/touch.ts'
import type { Page } from '@playwright/test'
import { menu, openMenu } from './support/menu.ts'
import { destinations } from '../../src/lib/destinations.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import { expect, flightHud, test } from './support/universe.ts'
import {
  expectAirborne,
  expectLanded,
  flyPaused,
  foldAutopilot,
  goByPressing,
  landAt,
  pickInAutopilot,
  stepUntilAttr,
} from './support/flight.ts'

// US2: landing and taking off (FR-017 to FR-022, contracts/landing-dom.md, contracts/routes.md).
const historyLength = (page: Page) => page.evaluate(() => history.length)
const said = (page: Page) => page.locator('#announcer')
const area = (page: Page) => page.locator('#flight-area')
/** The Land control of this size: E's button on a laptop, the round one on a phone. */
const landButton = (page: Page) => page.getByRole('button', { name: /^Land/ })

test('the autopilot lands by itself: announced, the card focused, the address and title right; Take off undoes it', async ({
  page,
  three,
}) => {
  test.slow() // many frames stepped under software WebGL
  await flyPaused(page)
  const entries = await historyLength(page)
  await pickInAutopilot(page, '/contact')
  await stepUntilAttr(page, 'data-journey', 'landing')
  await page.clock.runFor(20)
  await expect(said(page)).toHaveText('Landing at Contact')
  await expect(page).toHaveURL(/\/system$/)
  await expectLanded(page, '/contact')
  await expect(page.getByRole('dialog', { name: 'Contact' })).toBeVisible()
  await expect(page.locator('#land-title')).toBeFocused()
  await expect(page).toHaveTitle(/Contact/)
  expect(await historyLength(page)).toBe(entries + 1)

  // Opened: nothing left for a resize or a pause to play again.
  await expect(page.locator('.land-card')).not.toHaveAttribute('data-opening')
  // The card leaves the way it came: an animation that plays, not one already at its end.
  await page.locator('.land-card').evaluate((card) => {
    card.addEventListener('animationstart', (event) => {
      document.documentElement.dataset.testLeaving = (event as AnimationEvent).animationName
    })
  })
  await page.getByRole('button', { name: 'Take off' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-test-leaving', /^land-(iris|print)-out$/)
  await expectAirborne(page, '/contact')
  await page.clock.runFor(20)
  await expect(said(page)).toHaveText('Back in flight near Contact')
  // The landing began in the menu: focus goes back to its button.
  await expect(page.getByRole('button', { name: 'Autopilot', exact: true })).toBeFocused()
  await expect(page.locator('.land-prompt')).toHaveAttribute('data-dest', '/contact')
  // The ship is beside it.
  const [ship, earth] = [await three.transform('ship'), await three.transform('at:/contact')]
  expect(ship!.visible).toBe(true)
  expect(Math.hypot(ship!.x - earth!.x, ship!.z - earth!.z)).toBeLessThan(12)
  // Back leads to the hero, not to the card.
  await page.clock.resume()
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
})

test('E or Land lands within 3 s, once even when pressed twice (SC-004)', async ({
  page,
  isMobile,
}) => {
  test.slow()
  await flyPaused(page)
  await landAt(page, '/contact')
  await page.keyboard.press('Escape')
  await expectAirborne(page, '/contact')
  const entries = await historyLength(page)
  if (isMobile) await landButton(page).dblclick()
  else {
    await area(page).focus()
    await page.keyboard.press('e')
    await page.keyboard.press('e')
  }
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'landing')
  let ms = 0
  while (ms < 3000 && (await flightHud(page).getAttribute('data-journey')) !== 'landed') {
    await page.clock.runFor(100)
    ms += 100
  }
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed')
  await expectLanded(page, '/contact')
  // One entry for the card, in the place of the one Back left.
  expect(await historyLength(page)).toBe(entries)
  await page.keyboard.press('Escape')
  await expectAirborne(page, '/contact')
  await expect(area(page)).toBeFocused()
})

test('a click, or two taps, on a destination flies there and lands', async ({
  page,
  isMobile,
  touch,
}) => {
  test.slow()
  await flyPaused(page)
  await foldAutopilot(page)
  await goByPressing(page, '/contact', isMobile ? touch : null)
  await expectLanded(page, '/contact')
})

test('Esc during the swoop calls it off: no address, no history (rule 6)', async ({ page }) => {
  test.slow()
  await flyPaused(page)
  const entries = await historyLength(page)
  await pickInAutopilot(page, '/contact')
  await stepUntilAttr(page, 'data-journey', 'landing')
  await page.clock.runFor(400)
  await page.keyboard.press('Escape')
  await expectAirborne(page, '/contact')
  await page.clock.runFor(20)
  await expect(said(page)).toHaveText('Back in flight near Contact')
  expect(await historyLength(page)).toBe(entries)
})

test('phone: pulling the sheet down 80 px takes off, less does not', async ({
  page,
  isMobile,
  touch,
}) => {
  test.skip(!isMobile, 'the sheet is the phone card')
  test.slow()
  await flyPaused(page)
  await landAt(page, '/contact')
  const pull = async (by: number) => {
    // The rise runs in real time; the handle is where it ends.
    await page.waitForFunction(() =>
      document
        .querySelector('.land-card')!
        .getAnimations()
        .every((a) => a.playState !== 'running'),
    )
    const box = (await page.locator('.land-handle').boundingBox())!
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await touch.start([{ x, y }])
    await touch.move([{ x, y: y + by / 2 }])
    await touch.move([{ x, y: y + by }])
    await touch.end()
  }
  await pull(50)
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed')
  await pull(motion.sheet.dismiss + 10)
  await expectAirborne(page, '/contact')
})

test('steering an autopilot flight lands nothing (D-077)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keys on a laptop')
  test.slow()
  await flyPaused(page)
  await pickInAutopilot(page, '/about')
  await page.clock.runFor(600)
  await page.keyboard.down('w')
  await page.clock.runFor(100)
  await page.keyboard.up('w')
  await expect(flightHud(page)).not.toHaveAttribute('data-target')
  await page.clock.runFor(3000)
  await expect(flightHud(page)).toHaveAttribute('data-journey', /flying|approaching/)
  await expect(page).toHaveURL(/\/system$/)
})

test('while landed: Autopilot and Camera wait, no Boost, prompt or hint, the bar out of the Tab order but for the menu (D-097, D-180)', async ({
  page,
}) => {
  test.slow()
  await flyPaused(page)
  await landAt(page, '/contact')
  // Behind the card nothing of the bar is there for a screen reader, so it is found by its class.
  await expect(page.locator('.flight-autopilot')).toBeDisabled()
  for (const gone of ['.boost', '.land-prompt', '.flight-hint'])
    await expect(page.locator(gone)).toHaveCount(0)
  await expect(page.locator('.flight-labels')).toHaveCSS('visibility', 'hidden')
  const stops = await page
    .locator('.flight-bar button:not([disabled], .menu-button), #flight-area')
    .evaluateAll((els) => els.map((el) => (el as HTMLElement).tabIndex))
  expect(new Set(stops)).toEqual(new Set([-1]))
  // The flight's keys do nothing, and Tab goes round through the card and the menu's button.
  await page.keyboard.press('c')
  await page.keyboard.press('f')
  await expect(flightHud(page)).toHaveAttribute('data-autopilot', 'closed')
  await expect(flightHud(page)).toHaveAttribute('data-camera', 'high')
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab')
    expect(
      await page.evaluate(() => !!document.activeElement?.closest('.land-card, .menu-button')),
    ).toBe(true)
  }
  await openMenu(page)
  await expect(menu(page).getByRole('button', { name: /^Camera/ })).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(page.locator('#land-title')).toBeFocused()
  // A press on the sky beside the card keeps the focus in it.
  await page.mouse.click(20, 120)
  expect(await page.evaluate(() => !!document.activeElement?.closest('.land-card'))).toBe(true)
})

test('every destination is at most three actions from free flight (SC-003)', async ({ page }) => {
  await flyPaused(page)
  await foldAutopilot(page)
  for (const { id, name, group } of destinations) {
    let actions = 1 // the Autopilot button
    await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
    const item = page.locator('.autopilot').getByRole('menuitem', { name, exact: true })
    if (!(await item.isVisible())) {
      await page.getByRole('menuitem', { name: new RegExp(`^${group}`) }).click()
      actions++
    }
    await expect(item).toBeVisible()
    expect(actions + 1, id).toBeLessThanOrEqual(3)
    await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
  }
})

test('Next mission: straight from A to B; steering away on the way settles on /system (rules 5, 7, 12)', async ({
  page,
  isMobile,
  touch,
}) => {
  test.slow()
  const [a, b, c] = destinations.filter((d) => d.group === 'Projects')
  await flyPaused(page)
  await landAt(page, a!.id)
  const seen: string[] = []
  page.on('framenavigated', (frame) => seen.push(new URL(frame.url()).pathname))
  await page.getByRole('button', { name: /Next mission/ }).click()
  await expectLanded(page, b!.id)
  await expect(page.locator('#land-title')).toHaveText(b!.name)
  await expect(page.locator('#land-title')).toBeFocused()
  expect(seen).not.toContain('/system')
  await page.getByRole('button', { name: /Next mission/ }).click()
  await stepUntilAttr(page, 'data-target', c!.id)
  await page.clock.runFor(300)
  if (isMobile) {
    await touch.start([await knob(page, 0, -1)])
    await page.clock.runFor(100)
    await touch.end()
  } else {
    await page.keyboard.down('w')
    await page.clock.runFor(100)
    await page.keyboard.up('w')
  }
  await expect(flightHud(page)).not.toHaveAttribute('data-target')
  await expect(page).toHaveURL(/\/system$/)
})

test('reduced motion: landing and take-off are cuts, and the landed camera holds still', async ({
  page,
  three,
}) => {
  test.slow()
  await flyPaused(page, { reduce: true })
  await pickInAutopilot(page, '/contact')
  await page.clock.runFor(motion.duration.reduced + 200)
  await expectLanded(page, '/contact')
  expect((await three.transform('ship'))!.visible).toBe(false)
  await page.keyboard.press('Escape')
  await page.clock.runFor(100)
  await expectAirborne(page, '/contact')
})

test('reduced motion switched on mid-swoop finishes it; with the card open it changes nothing else', async ({
  page,
}) => {
  test.slow()
  await flyPaused(page)
  await pickInAutopilot(page, '/contact')
  await stepUntilAttr(page, 'data-journey', 'landing')
  await page.clock.runFor(200)
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'landing')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.runFor(100)
  await expectLanded(page, '/contact')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.clock.runFor(100)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.runFor(100)
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed')
})
