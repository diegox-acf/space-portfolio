import type { Page } from '@playwright/test'
import { destinations } from '../../src/lib/destinations.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import { expect, flightHud, launch, skipWarp, test, waitForUniverse } from './support/universe.ts'

// US2: the autopilot (FR-020 to FR-028, D-076, D-077; contracts/flight-dom.md › Autopilot).
const menu = (page: Page) => page.getByRole('menu', { name: 'Autopilot' })
const first = (group: string) => destinations.find((d) => d.group === group)!
const project = first('Projects')

/** Loads the hero, pauses the clock, launches and skips the warp: the visitor is flying. */
async function flying(page: Page, { reduce = false } = {}) {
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

/** Steps the clock until the HUD has `name="value"`. */
async function stepUntilAttr(page: Page, name: string, value: string | null, limit = 50) {
  for (let i = 0; i < limit; i++) {
    if ((await flightHud(page).getAttribute(name)) === value) return
    await page.clock.runFor(100)
  }
  if (value === null) await expect(flightHud(page)).not.toHaveAttribute(name)
  else await expect(flightHud(page)).toHaveAttribute(name, value)
}

/** A destination's label centre on screen (the scene places labels each frame). */
async function labelCentre(page: Page, id: string) {
  await page.clock.runFor(50)
  const box = await page.locator(`.flight-label[data-dest="${id}"]`).boundingBox()
  expect(box, `label for ${id}`).not.toBeNull()
  return { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 }
}

test('every destination is at most two choices away once the menu is open (FR-024)', async ({
  page,
}) => {
  await flying(page)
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
  expect([...names].sort()).toEqual(destinations.map((d) => d.name).sort())
})

test('by mouse: a grouped destination in two clicks, 2–3 s on the dotted path, then the land prompt', async ({
  page,
  three,
}) => {
  await flying(page)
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
  await stepUntilAttr(page, 'data-target', null, 12)
  await expect(flightHud(page)).toHaveAttribute('data-in-range', project.id)
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'approaching')
  await expect(page.locator('.land-prompt')).toHaveAttribute('data-dest', project.id)
  await expect(page.locator('#announcer')).toContainText(`Arrived at ${project.name}.`)
  expect((await three.transform('autopilot-path'))?.visible).toBe(false)
  // The ship keeps pace with the orbiting planet, so the prompt never expires on its own (D-083).
  await page.clock.runFor(12_000)
  await expect(flightHud(page)).toHaveAttribute('data-in-range', project.id)
})

test("laptop: the prompt's Land (E) button lands by mouse (D-083)", async ({ page, isMobile }) => {
  test.skip(isMobile, 'the laptop prompt')
  await flying(page)
  await page.getByRole('menuitem', { name: 'Contact' }).click()
  await stepUntilAttr(page, 'data-in-range', '/contact')
  const land = page.getByRole('button', { name: 'Land (E)' })
  await expect(land).toBeVisible()
  await land.click()
  await page.clock.runFor(1000)
  await page.clock.resume()
  await expect(page).toHaveURL(/\/contact$/)
})

test('by keyboard only: F, the arrows and Enter, then E lands on the plain page (D-076)', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'keyboard on a laptop')
  await flying(page)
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
  await stepUntilAttr(page, 'data-in-range', project.id)
  await page.keyboard.press('e')
  await page.clock.runFor(1000)
  await page.clock.resume()
  await expect(page).toHaveURL(new RegExp(`${project.id}$`))
  await expect(flightHud(page)).toBeHidden()
  // Focus moves to the destination page's heading (the HUD that held it is hidden).
  await expect(page.locator('main h1')).toBeFocused()
  expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBeNull()
  // Back returns to the flight where it was (rule 7).
  await page.goBack()
  await expect(page).toHaveURL(/\/system$/)
  await expect(flightHud(page)).toBeVisible()
  await expect(flightHud(page)).toHaveAttribute('data-in-range', project.id)
  await expect(page.locator('#flight-area')).toBeFocused()
})

test('phone: the round Land button sits at the bottom right and lands', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'the Land button is the phone control')
  await flying(page)
  await page.getByRole('menuitem', { name: 'Contact' }).click()
  await stepUntilAttr(page, 'data-in-range', '/contact')
  const land = page.getByRole('button', { name: 'Land' })
  const box = (await land.boundingBox())!
  const size = page.viewportSize()!
  expect(box.width).toBeGreaterThanOrEqual(64)
  expect(box.x + box.width).toBeGreaterThan(size.width - 40)
  expect(box.y + box.height).toBeGreaterThan(size.height - 40)
  await land.click()
  await page.clock.runFor(1000)
  await page.clock.resume()
  await expect(page).toHaveURL(/\/contact$/)
})

test('a click or a quick tap on a destination in view starts the autopilot (D-077)', async ({
  page,
  isMobile,
  touch,
}) => {
  await flying(page)
  if ((await flightHud(page).getAttribute('data-autopilot')) === 'open')
    await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
  await expect(flightHud(page)).toHaveAttribute('data-autopilot', 'closed')
  const about = await labelCentre(page, '/about')
  if (isMobile) await touch.tap(about)
  else await page.mouse.click(about.x, about.y)
  await expect(flightHud(page)).toHaveAttribute('data-target', '/about')
})

test('steering hands control back: a flight key or holding the sky (D-077)', async ({
  page,
  isMobile,
  touch,
}) => {
  await flying(page)
  await page.getByRole('menuitem', { name: 'Contact' }).click()
  await expect(flightHud(page)).toHaveAttribute('data-target', '/contact')
  await page.clock.runFor(600)
  if (isMobile) {
    const size = page.viewportSize()!
    await touch.start([{ x: size.width / 2, y: size.height * 0.7 }])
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
  await flying(page)
  await page.getByRole('menuitem', { name: 'Contact' }).click()
  await page.clock.runFor(800)
  const mid = await three.transform('ship')
  await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Stack' }).click()
  await expect(flightHud(page)).toHaveAttribute('data-target', '/stack')
  await page.clock.runFor(50)
  const after = await three.transform('ship')
  expect(Math.hypot(after!.x - mid!.x, after!.z - mid!.z)).toBeLessThan(2)
  await stepUntilAttr(page, 'data-in-range', '/stack')
})

test('reduced motion: a 250 ms cut, and turning it on mid-flight finishes as a cut', async ({
  page,
}) => {
  await flying(page, { reduce: true })
  await page.getByRole('menuitem', { name: 'Contact' }).click()
  await page.clock.runFor(motion.duration.reduced + 100)
  await expect(flightHud(page)).toHaveAttribute('data-in-range', '/contact')
  await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.getByRole('menuitem', { name: 'Stack' }).click()
  await page.clock.runFor(500)
  await expect(flightHud(page)).toHaveAttribute('data-target', '/stack')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.runFor(motion.duration.reduced + 100)
  await expect(flightHud(page)).toHaveAttribute('data-in-range', '/stack')
})
