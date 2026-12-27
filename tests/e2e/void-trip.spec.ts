import type { Page } from '@playwright/test'
import { WAY_OUT } from '../../src/universe/logic/area.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'
import {
  expectAirborne,
  expectLanded,
  flyPaused,
  foldAutopilot,
  goByPressing,
  landAt,
  pauseClock,
  pickInAutopilot,
  stepUntilAttr,
} from './support/flight.ts'
import { lastBlock, open, poweredOff, send } from './support/terminal.ts'
import { expect, flightHud, loseContext, test, waitForUniverse } from './support/universe.ts'

// Feature 006, US1: the trip to the black hole and back (contracts/trip.md, quickstart 1 to 10).
const VOID = '/dev/null'
const layer = (page: Page) => page.locator('.universe-layer')
const said = (page: Page) => page.locator('#announcer')
/** The page's own clock, which these tests step. */
const now = (page: Page) => page.evaluate(() => performance.now())
const historyLength = (page: Page) => page.evaluate(() => history.length)
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** Every announcement, once each, from here on. */
async function recordSaid(page: Page) {
  await page.evaluate(() => {
    const heard: string[] = []
    Object.assign(window, { __spHeard: heard })
    const box = document.querySelector('#announcer')!
    new MutationObserver(() => {
      if (box.textContent) heard.push(box.textContent)
    }).observe(box, { childList: true, characterData: true, subtree: true })
  })
  return () => page.evaluate(() => (window as unknown as { __spHeard: string[] }).__spHeard)
}

/** Picks the black hole and steps until the warp's streaks play. */
async function warping(page: Page) {
  await pickInAutopilot(page, VOID)
  await stepUntilAttr(page, 'data-journey', 'warping')
}

test('from Earth: the turn, the warp, the landing and the card within 8 s (quickstart 1, SC-001)', async ({
  page,
  three,
}) => {
  test.slow() // the whole trip stepped under software WebGL
  await flyPaused(page)
  const entries = await historyLength(page)
  const heard = await recordSaid(page)
  const started = await now(page)
  await pickInAutopilot(page, VOID)
  await expect(flightHud(page)).toHaveAttribute('data-area', 'system')
  await stepUntilAttr(page, 'data-journey', 'warping')
  const ship = (await three.transform('ship'))!
  expect(Math.abs(turn(ship.heading - WAY_OUT.system))).toBeLessThan(0.05)
  await expect(page).toHaveURL(/\/system$/)
  await stepUntilAttr(page, 'data-journey', 'flying')
  await expect(flightHud(page)).toHaveAttribute('data-area', 'void')
  await expect(flightHud(page)).toHaveAttribute('data-target', VOID)
  await expectLanded(page, VOID)
  expect((await now(page)) - started).toBeLessThan(8000)
  await expect(page.locator('#land-title')).toHaveText('Things that fell in')
  await expect(page.locator('#land-title')).toBeFocused()
  expect(await historyLength(page)).toBe(entries + 1)
  await page.clock.runFor(200)
  expect(await heard()).toEqual(expect.arrayContaining(['Warping to the black hole.']))
  expect((await heard()).filter((text) => /Warping|Beside/.test(text))).toHaveLength(1)
  const { calls, triangles } = await three.render()
  expect(calls).toBeLessThan(100)
  expect(triangles).toBeLessThan(150_000)

  // Quickstart 5: take-off, beside the hole; nothing pulls.
  await page.keyboard.press('Escape')
  await expectAirborne(page, VOID)
  await expect(flightHud(page)).toHaveAttribute('data-area', 'void')
  const beside = (await three.transform('ship'))!
  await page.clock.runFor(3000)
  const still = (await three.transform('ship'))!
  expect(Math.hypot(still.x - beside.x, still.z - beside.z)).toBeLessThan(0.05)
  expect(Math.hypot(still.x, still.z)).toBeGreaterThan(LAYOUT.void.ring)
})

test('Space ends the streaks: the card within 5 s (quickstart 2)', async ({ page }) => {
  test.slow()
  await flyPaused(page)
  const started = await now(page)
  await warping(page)
  await page.keyboard.press('Space')
  await expectLanded(page, VOID)
  expect((await now(page)) - started).toBeLessThan(5000)
})

test('a press on the far black hole starts the same trip (quickstart 3)', async ({
  page,
  isMobile,
  touch,
}) => {
  test.slow()
  await flyPaused(page)
  await foldAutopilot(page)
  // The high camera looks down at the start: far places are in view from chase.
  const camera = page.getByRole('button', { name: /^Camera: / })
  await camera.click()
  await camera.click()
  await page.clock.runFor(3000)
  await goByPressing(page, VOID, isMobile ? touch : null)
  await stepUntilAttr(page, 'data-journey', 'warping')
  await expectLanded(page, VOID)
})

test('there, home and there again by Back and Forward (quickstart 6)', async ({ page }) => {
  test.slow()
  await flyPaused(page, { reduce: true })
  const contact = '/contact'
  await landAt(page, VOID)
  await page.keyboard.press('Escape')
  await expectAirborne(page, VOID)
  const heard = await recordSaid(page)
  await landAt(page, contact)
  await expect(flightHud(page)).toHaveAttribute('data-area', 'system')
  expect(await heard()).toContain('Warping home.')
  // From card to card: each Back and Forward flies between the areas.
  await open(page)
  await send(page, 'open null')
  await poweredOff(page)
  await expectLanded(page, VOID)
  await page.goBack()
  await expectLanded(page, contact)
  await page.goForward()
  await expectLanded(page, VOID)
  await expect(flightHud(page)).toHaveAttribute('data-area', 'void')
})

test.describe('the address during the warp (V5 to V8)', () => {
  test('Back to the hero ends it and plays the return', async ({ page }) => {
    await flyPaused(page)
    await warping(page)
    await page.goBack()
    await expect(page).toHaveURL(/\/$/)
    await page.clock.resume()
    await expect(layer(page)).toHaveAttribute('data-journey', 'hero', { timeout: 30_000 })
    await expect(page.locator('#hero-name')).toBeFocused()
    // The next launch starts beside Earth again.
    await expect(page.getByRole('button', { name: /Launch/ })).toBeVisible()
  })

  test('Back to /system drops the target; Forward to a place goes there afterwards', async ({
    page,
  }) => {
    test.slow()
    await flyPaused(page)
    await landAt(page, '/contact')
    await open(page)
    await send(page, 'open null')
    await expect(lastBlock(page)).toContainText('› AUTOPILOT ENGAGED')
    await poweredOff(page)
    await stepUntilAttr(page, 'data-journey', 'warping')
    await expect(page).toHaveURL(/\/contact$/)
    await page.goBack()
    await expect(page).toHaveURL(/\/system$/)
    await stepUntilAttr(page, 'data-journey', 'flying')
    await expect(flightHud(page)).toHaveAttribute('data-area', 'void')
    await expect(flightHud(page)).not.toHaveAttribute('data-target')
    await page.clock.runFor(200)
    await expect(said(page)).toHaveText('Beside the black hole.')

    // Home by the autopilot, and Forward while the streaks play.
    await pickInAutopilot(page, '/about')
    await stepUntilAttr(page, 'data-journey', 'warping')
    await page.goForward()
    await expect(page).toHaveURL(/\/contact$/)
    await expectLanded(page, '/contact')
    await expect(flightHud(page)).toHaveAttribute('data-area', 'system')
  })

  test('another page of the site: parked once the warp has ended', async ({ page }) => {
    test.slow()
    // Arrive at the hero from a page, in one document.
    await page.clock.install({ time: Date.parse('2026-12-23T12:00:00Z') })
    await page.goto('/colophon')
    await page
      .getByRole('link', { name: /Diegox/ })
      .first()
      .click()
    await expect(page).toHaveURL(/\/$/)
    await page.reload()
    await waitForUniverse(page, 'ready')
    await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
    await page.locator('footer').getByRole('link', { name: 'Colophon' }).click()
    await expect(page).toHaveURL(/\/colophon$/)
    await page
      .getByRole('link', { name: /Diegox/ })
      .first()
      .click()
    await expect(page).toHaveURL(/\/$/)
    await waitForUniverse(page, 'ready')
    await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
    await pauseClock(page)
    await page.getByRole('button', { name: /Launch/ }).click()
    await page.keyboard.press('Escape')
    await stepUntilAttr(page, 'data-journey', 'flying')
    await expect(page).toHaveURL(/\/system$/)
    await warping(page)
    await page.evaluate(() => history.go(-2))
    await expect(page).toHaveURL(/\/colophon$/)
    await page.clock.resume()
    await expect(layer(page)).toHaveAttribute('data-journey', 'parked', { timeout: 30_000 })
    await expect(page.locator('main h1')).toBeVisible()
  })
})

test('Continue flight to the black hole: straight there, no streaks (quickstart 8, V9)', async ({
  page,
}) => {
  test.slow()
  await page.addInitScript(() => localStorage.setItem('sp:last', '/dev/null'))
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await page.evaluate(() => {
    const seen: string[] = []
    Object.assign(window, { __spWarps: seen })
    const layer = document.querySelector('.universe-layer')!
    new MutationObserver(() => {
      const at = `${layer.getAttribute('data-journey')} ${layer.getAttribute('data-area')}`
      if (seen.at(-1) !== at) seen.push(at)
    }).observe(layer, { attributes: true })
  })
  await page.getByRole('button', { name: 'Continue flight' }).click()
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed', { timeout: 60_000 })
  await expect(page).toHaveURL(/\/dev\/null$/)
  const seen = await page.evaluate(() => (window as unknown as { __spWarps: string[] }).__spWarps)
  // One crossfade out of the hero; never free flight in the solar system on the way.
  expect(seen).not.toContain('flying system')
  expect(seen.filter((at) => at.startsWith('flying'))).toEqual(['flying void'])
})

test.describe('by hand, in June (quickstart 9)', () => {
  // Earth is then on the black hole's side of the sun.
  test.use({ testDate: null })

  /** Turns the ship until it faces `heading`. */
  async function face(
    page: Page,
    three: { transform: (name: string) => Promise<{ heading: number } | null> },
    heading: number,
  ) {
    await page.locator('#flight-area').focus()
    for (let i = 0; i < 60; i++) {
      const off = turn(heading - (await three.transform('ship'))!.heading)
      if (Math.abs(off) < 0.12) return
      const key = off > 0 ? 'a' : 'd'
      await page.keyboard.down(key)
      await page.clock.runFor(Math.abs(off) > 0.6 ? 200 : 50)
      await page.keyboard.up(key)
    }
    throw new Error('The ship never faced the way out')
  }
  async function boost(page: Page, offer: string) {
    await page.keyboard.down('w')
    await page.keyboard.down('Shift')
    await stepUntilAttr(page, 'data-journey', 'flying')
    for (let i = 0; i < 80 && !(await page.locator('.land-prompt[data-offer]').count()); i++)
      await page.clock.runFor(100)
    await page.keyboard.up('Shift')
    await page.keyboard.up('w')
    await expect(page.locator('.land-prompt')).toHaveAttribute('data-offer', offer)
  }

  test('near the edge E warps to the hole, and away from the hole home again', async ({
    page,
    three,
    isMobile,
  }) => {
    test.setTimeout(180_000)
    await flyPaused(page, { date: Date.UTC(2027, 5, 21, 12) })
    await foldAutopilot(page)
    const go = async () => {
      if (isMobile) await page.getByRole('button', { name: 'Warp', exact: true }).click()
      else await page.keyboard.press('e')
    }
    await face(page, three, WAY_OUT.system)
    await boost(page, 'far')
    await page.clock.runFor(50)
    await expect(said(page)).toHaveText(
      isMobile ? 'Tap Warp to warp to the black hole.' : 'Press E to warp to the black hole.',
    )
    await go()
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'warping')
    await stepUntilAttr(page, 'data-journey', 'flying')
    await expect(flightHud(page)).toHaveAttribute('data-area', 'void')
    await expect(page.locator('.land-prompt')).toHaveCount(0)
    await page.clock.runFor(100)
    await expect(said(page)).toHaveText('Beside the black hole.')
    await expect(page).toHaveURL(/\/system$/)

    await face(page, three, WAY_OUT.void)
    await boost(page, 'home')
    await go()
    await stepUntilAttr(page, 'data-journey', 'flying')
    await expect(flightHud(page)).toHaveAttribute('data-area', 'system')
    await page.clock.runFor(100)
    await expect(said(page)).toHaveText('Back beside Earth.')
    const ship = (await three.transform('ship'))!
    const earth = (await three.transform('body:earth'))!
    expect(Math.hypot(ship.x - earth.x, ship.z - earth.z)).toBeLessThan(12)
    await expect(flightHud(page)).not.toHaveAttribute('data-in-range')
  })
})

test('a trip called off while the ship turns: the land prompt is there again', async ({ page }) => {
  test.slow()
  await flyPaused(page)
  await landAt(page, VOID)
  await page.keyboard.press('Escape')
  await expectAirborne(page, VOID)
  await pickInAutopilot(page, '/contact')
  await page.clock.runFor(300)
  await expect(flightHud(page)).not.toHaveAttribute('data-in-range')
  await page.locator('#flight-area').focus()
  await page.keyboard.down('a')
  await page.clock.runFor(100)
  await page.keyboard.up('a')
  await page.clock.runFor(300)
  await expect(flightHud(page)).toHaveAttribute('data-in-range', VOID)
  await expect(flightHud(page)).toHaveAttribute('data-area', 'void')
})

test('open /dev/null from the hero: there, and landed (quickstart 27)', async ({ page }) => {
  test.slow()
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await page.keyboard.press('Control+Backquote')
  await send(page, 'open null')
  await expect(lastBlock(page)).toContainText('› AUTOPILOT ENGAGED')
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed', { timeout: 60_000 })
  await expect(flightHud(page)).toHaveAttribute('data-area', 'void')
  await expect(page).toHaveURL(/\/dev\/null$/)
})

test('lost graphics beside the hole: its plain page with the notice (quickstart 30)', async ({
  page,
}) => {
  test.slow()
  await flyPaused(page, { reduce: true })
  await landAt(page, VOID)
  await page.clock.resume()
  await loseContext(page)
  await expect(page.getByRole('alert').filter({ hasText: /universe stopped/i })).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: VOID })).toBeVisible()
  await expect(page).toHaveURL(/\/dev\/null$/)
})
