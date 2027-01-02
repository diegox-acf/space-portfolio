import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { motion } from '../../tokens/generated/tokens.ts'
import { offCv } from '../../content/off-cv.ts'
import { FOUND_KEY } from '../../src/state/found-404.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'
import {
  expectAirborne,
  face,
  flyPaused,
  foldAutopilot,
  landAt,
  pauseClock,
  stepUntilAttr,
} from './support/flight.ts'
import { openHill, goIn, expectSky, skyHud } from './support/sky.ts'
import {
  chip,
  lastBlock,
  open,
  poweredOff,
  pressShortcut,
  run,
  send,
  terminal,
} from './support/terminal.ts'
import type { ThreeReader } from './support/three-hook.ts'
import { createTouch } from './support/touch.ts'
import {
  expect,
  flightHud,
  listening,
  recordRequests,
  TEST_DATE,
  test,
  waitForUniverse,
} from './support/universe.ts'

// Feature 011, quickstart 1 to 10 and 17: the way through the edge, Planet 404, its card, what is
// found, and that nothing gives it away before. The probe with the hint is the nearest place to it.
const PLANET = '.planet-404'
const PROBE = '/extras/extra-4'
/** From the edge to the planet is some 600 frames, and CI draws them slowly (stepUntilAttr). */
const LONG = process.env.CI ? 240_000 : 60_000
/** The words last until 2.4 s after; the probe rests about 80 units out. */
const { edge } = LAYOUT.planet404
const words = (page: Page) => page.locator('.leaving')
const corner = (page: Page) => page.locator('.flight-home [data-patch="404"]')

const shipAt = async (three: ThreeReader) => (await three.transform('ship'))!
const fromSun = async (three: ThreeReader) => {
  const { x, z } = await shipAt(three)
  return Math.hypot(x, z)
}
/** The heading from the ship to the planet, where it is now. */
async function headingOut(three: ThreeReader) {
  const [ship, planet] = [await shipAt(three), (await three.transform('planet-404'))!]
  return Math.atan2(ship.x - planet.x, ship.z - planet.z)
}
async function aimOut(page: Page, three: ThreeReader) {
  const heading = await headingOut(three)
  await face(page, three, () => heading, 0.05)
}

/** Free flight at the last probe, the nose on the lamp. */
async function besideTheProbe(page: Page, three: ThreeReader, options?: { reduce?: boolean }) {
  await flyPaused(page, options)
  await landAt(page, PROBE)
  await page.keyboard.press('Escape')
  await expectAirborne(page, PROBE)
  await foldAutopilot(page)
  await aimOut(page, three)
}

/** Steps the clock until something is true; bounded in fake time, so a miss fails at once. */
async function stepUntil(page: Page, what: string, done: () => Promise<boolean>, seconds = 25) {
  for (let i = 0; i < seconds * 10; i++) {
    if (await done()) return
    await page.clock.runFor(100)
  }
  throw new Error(`Never happened: ${what}`)
}

/** Thrust at the lamp until the words show. */
async function untilLeaving(page: Page) {
  await page.keyboard.down('w')
  await stepUntil(page, 'the words', async () => (await words(page).count()) > 0)
}

async function flyThrough(page: Page, three: ThreeReader, options?: { reduce?: boolean }) {
  await besideTheProbe(page, three, options)
  await untilLeaving(page)
  await stepUntilAttr(page, 'data-outside', 'through')
  await page.keyboard.up('w')
}

/** How much of the stage's 2D canvas is drawn on: the stars that stretch, or the night of the fade. */
const covered = (page: Page) =>
  page.locator('.universe-warp').evaluate((el) => {
    const canvas = el as HTMLCanvasElement
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
    let drawn = 0
    for (let i = 3; i < data.length; i += 4) if (data[i]! > 100) drawn++
    return drawn / (data.length / 4)
  })

/** Everything about the page that must stay the same. */
const place = (page: Page) =>
  page.evaluate(() => `${location.pathname} ${history.length} ${document.title}`)

/** Axe waits on timers, so the clock runs meanwhile. */
async function noViolations(page: Page) {
  await page.clock.resume()
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .exclude('.grain')
    .analyze()
  expect(
    result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`),
  ).toEqual([])
  await pauseClock(page)
}

test('elsewhere the edge turns the ship back, and nothing gives the planet away (1, 9)', async ({
  page,
  three,
}) => {
  test.setTimeout(300_000)
  await besideTheProbe(page, three)
  // Off the lamp, but outward.
  const heading = (await headingOut(three)) + 0.7
  await face(page, three, () => heading)
  await page.keyboard.down('w')
  let farthest = 0
  for (let i = 0; i < 70; i++) {
    await page.clock.runFor(200)
    farthest = Math.max(farthest, await fromSun(three))
  }
  await page.keyboard.up('w')
  expect(farthest).toBeGreaterThan(95)
  expect(farthest).toBeLessThanOrEqual(LAYOUT.edgeHard + 1e-6)
  await expect(words(page)).toHaveCount(0)
  await expect(flightHud(page)).not.toHaveAttribute('data-outside')
  expect(await page.evaluate(() => document.body.innerHTML)).not.toMatch(/planet[- ]404/i)
})

test('through the edge, the card, both files, and back inside (3, 6, 7, 8)', async ({
  page,
  three,
}) => {
  test.setTimeout(420_000)
  await besideTheProbe(page, three)
  const before = await place(page)
  await untilLeaving(page)
  await expect(words(page)).toContainText('leaving the heliopause…')
  await expect(words(page).locator('i')).toHaveCount(9)
  await stepUntilAttr(page, 'data-outside', 'through')
  await page.clock.runFor(100)
  await expect(page.locator('#announcer')).toHaveText('Leaving the heliopause')
  await expect(words(page).locator('i')).toHaveCount(0)
  // A long way in the dark, after the lamp: no planet and no name yet (D-159).
  const label = page.locator(`.flight-label[data-dest="${PLANET}"]`)
  await page.clock.runFor(3000)
  await expect(label).toHaveCount(0)
  expect((await three.transform('body:planet-404'))!.visible).toBe(false)
  // Straight on, the prompt of a place like any other.
  await stepUntilAttr(page, 'data-in-range', PLANET, LONG)
  await page.keyboard.up('w')
  await expect(words(page)).toHaveCount(0)
  await expect(label).toBeVisible()
  await expect(corner(page)).toHaveCount(0)

  await page.locator('#flight-area').press('e')
  await stepUntilAttr(page, 'data-journey', 'landed')
  const card = page.getByRole('dialog', { name: 'Lost & found' })
  await expect(card).toBeVisible()
  await expect(card.getByRole('heading', { level: 2 })).toBeFocused()
  await expect(corner(page)).toBeVisible()
  expect(await place(page)).toBe(before)
  await page.clock.runFor(2000)
  await expect(page.locator('#announcer')).toHaveText(
    'Planet 404 found. Its patch is in the corner now.',
  )
  await noViolations(page)
  for (const kind of ['SVG', 'PNG']) {
    const file = page.waitForEvent('download')
    await card.getByRole('link', { name: `Download the patch as ${kind}` }).click()
    expect((await file).suggestedFilename()).toBe(`planet-404-patch.${kind.toLowerCase()}`)
  }
  expect(await place(page)).toBe(before)

  await page.keyboard.press('Escape')
  await stepUntilAttr(page, 'data-journey', 'approaching')
  await expect(flightHud(page)).toHaveAttribute('data-in-range', PLANET)
  expect(await place(page)).toBe(before)

  // Away from it, outward: turned back softly.
  const planet = (await three.transform('planet-404'))!
  const outward = Math.atan2(-planet.x, -planet.z)
  await page.locator('#flight-area').focus()
  await face(page, three, () => outward)
  await page.keyboard.down('w')
  let farthest = 0
  // Out, turned round, and on its way back: longer, and the thrust takes it home.
  for (let i = 0; i < 20; i++) {
    await page.clock.runFor(200)
    const ship = await shipAt(three)
    farthest = Math.max(farthest, Math.hypot(ship.x - planet.x, ship.z - planet.z))
  }
  await page.keyboard.up('w')
  expect(farthest).toBeGreaterThan(edge - 3)
  expect(farthest).toBeLessThanOrEqual(LAYOUT.planet404.edgeHard + 1e-6)

  // Home: nothing holds the ship.
  await face(page, three, () => outward + Math.PI)
  await page.keyboard.down('w')
  await stepUntil(
    page,
    'inside again',
    async () => (await flightHud(page).getAttribute('data-outside')) === null,
  )
  await page.keyboard.up('w')
  expect(await fromSun(three)).toBeLessThan(LAYOUT.edge + 1)
  expect(await place(page)).toBe(before)
})

test('turning away after two seconds: nothing happens (3)', async ({ page, three }) => {
  test.setTimeout(300_000)
  await besideTheProbe(page, three)
  await untilLeaving(page)
  await page.clock.runFor(1500)
  await expect(words(page)).toBeVisible()
  // The stars stretch: lines, not a cover.
  const lines = await covered(page)
  expect(lines).toBeGreaterThan(0.001)
  expect(lines).toBeLessThan(0.5)
  await page.keyboard.down('a')
  await stepUntil(page, 'the words go', async () => (await words(page).count()) === 0, 5)
  await page.keyboard.up('a')
  await page.keyboard.up('w')
  await page.clock.runFor(4000)
  await expect(flightHud(page)).not.toHaveAttribute('data-outside')
  expect(await fromSun(three)).toBeLessThanOrEqual(LAYOUT.edgeHard + 1e-6)
})

test('the terminal in between holds the time (5)', async ({ page, three }) => {
  test.setTimeout(300_000)
  await besideTheProbe(page, three)
  await untilLeaving(page)
  await page.clock.runFor(1000)
  const full = words(page).locator('i[data-full]')
  const dots = await full.count()
  expect(dots).toBeGreaterThan(1)
  await page.keyboard.up('w')
  await open(page)
  // Longer than the second it stands still without thrust (D-157).
  await page.clock.runFor(1500)
  await pressShortcut(page)
  await stepUntil(
    page,
    'the terminal is gone',
    async () => (await page.getByRole('dialog', { name: 'Terminal' }).count()) === 0,
  )
  await page.locator('#flight-area').focus()
  await page.keyboard.down('w')
  await page.clock.runFor(200)
  await expect(words(page)).toBeVisible()
  expect(await full.count()).toBeGreaterThanOrEqual(dots)
  await stepUntilAttr(page, 'data-outside', 'through')
  await page.keyboard.up('w')
})

test('the words fit a 320 px screen, as at 400 % zoom', async ({ page, three }) => {
  test.setTimeout(300_000)
  await besideTheProbe(page, three)
  await untilLeaving(page)
  await page.setViewportSize({ width: 320, height: 256 })
  await page.clock.runFor(200)
  const box = (await words(page).boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(320)
  for (const dot of [words(page).locator('i').first(), words(page).locator('i').last()])
    await expect(dot).toBeInViewport({ ratio: 1 })
  await page.keyboard.up('w')
})

test('a finger held on the lamp (4)', async ({ page, three }, info) => {
  test.skip(info.project.name !== 'phone', 'A finger')
  test.setTimeout(300_000)
  await besideTheProbe(page, three)
  const { width, height } = page.viewportSize()!
  // Where it is drawn: outside the picture, at its border, clear of the bar (D-154).
  const lamp = async () => {
    const { at } = (await three.seen('lamp-404'))!
    const half = Math.tan((motion.cameras.fov * Math.PI) / 360) * -at.z
    const [x, y] = [at.x / half / (width / height), at.y / half]
    const over = Math.max(
      Math.abs(x) / (1 - (72 * 2) / width),
      Math.abs(y) / (1 - (128 * 2) / height),
      1,
    )
    return { x: ((x / over + 1) / 2) * width, y: ((1 - y / over) / 2) * height }
  }
  const touch = await createTouch(page)
  await touch.start([await lamp()])
  await page.clock.runFor(400)
  await stepUntil(page, 'through', async () => {
    await touch.move([await lamp()])
    return (await flightHud(page).getAttribute('data-outside')) === 'through'
  })
  await touch.end()
})

test('reduced motion: the lamp is lit in its ring, and the way through is a fade (17)', async ({
  page,
  three,
}) => {
  test.setTimeout(300_000)
  await besideTheProbe(page, three, { reduce: true })
  for (let i = 0; i < 12; i++) {
    await page.clock.runFor(300)
    const lamp = (await three.seen('lamp-404'))!
    expect(lamp.values.room).toBeGreaterThan(1)
    expect((await three.transform('lamp-404'))!.visible).toBe(true)
  }
  await untilLeaving(page)
  await page.clock.runFor(1000)
  // No stars stretch; then one short fade, over the whole picture.
  expect(await covered(page)).toBe(0)
  let most = 0
  for (let i = 0; i < 100 && most < 0.99; i++) {
    await page.clock.runFor(40)
    most = Math.max(most, await covered(page))
  }
  expect(most).toBeGreaterThan(0.99)
  await stepUntilAttr(page, 'data-outside', 'through')
  await page.keyboard.up('w')
  await page.clock.runFor(3000)
  expect(await covered(page)).toBe(0)
  await expect(words(page)).toHaveCount(0)
  await expect(flightHud(page)).toHaveAttribute('data-outside', 'through')
})

test.describe('once it is found', () => {
  test('the autopilot flies there, also at 400 % zoom, and home again (8, 9)', async ({ page }) => {
    test.setTimeout(300_000)
    await page.addInitScript((key) => localStorage.setItem(key, '1'), FOUND_KEY)
    await flyPaused(page)
    await expect(corner(page)).toBeVisible()
    if ((await flightHud(page).getAttribute('data-autopilot')) === 'closed')
      await page.getByRole('button', { name: 'Autopilot', exact: true }).click()
    await page.getByRole('menuitem', { name: 'Planet 404' }).click()
    await stepUntilAttr(page, 'data-journey', 'landed')
    await expect(flightHud(page)).toHaveAttribute('data-at', PLANET)
    await expect(flightHud(page)).toHaveAttribute('data-outside', 'through')
    await expect(page).toHaveURL(/\/system$/)
    await page.setViewportSize({ width: 320, height: 256 })
    await page.clock.runFor(300)
    await noViolations(page)
    const takeOff = page.getByRole('button', { name: 'Take off' })
    await expect(takeOff).toBeInViewport()
    expect(
      await page.locator('.land-scroll').evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(0)
    await takeOff.click()
    await stepUntilAttr(page, 'data-journey', 'approaching')
    await page.setViewportSize({ width: 1280, height: 800 })
    await landAt(page, '/contact')
    await expect(flightHud(page)).not.toHaveAttribute('data-outside')
  })

  test('its patch is in the sky’s corner, and plain pages keep the mission patch (8)', async ({
    page,
  }) => {
    await page.addInitScript((key) => localStorage.setItem(key, '1'), FOUND_KEY)
    await openHill(page)
    await expect(page.locator('[data-patch="404"]')).toHaveCount(0)
    await goIn(page)
    await expectSky(page)
    await expect(skyHud(page).locator('[data-patch="404"]')).toBeVisible()
    await page.goto('/about')
    await listening(page)
    await expect(page.getByRole('banner').locator('svg').first()).toBeVisible()
    await expect(page.locator('[data-patch="404"]')).toHaveCount(0)
  })

  test('no storage: found for this visit, without an error (10)', async ({ page, three }) => {
    test.setTimeout(300_000)
    await page.addInitScript(() => {
      const blocked = () => {
        throw new DOMException('Blocked', 'SecurityError')
      }
      Object.defineProperty(window, 'localStorage', { get: blocked })
    })
    await flyThrough(page, three)
    await page.keyboard.down('w')
    await stepUntilAttr(page, 'data-in-range', PLANET, LONG)
    await page.keyboard.up('w')
    await page.locator('#flight-area').press('e')
    await stepUntilAttr(page, 'data-journey', 'landed')
    await expect(corner(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await stepUntilAttr(page, 'data-journey', 'approaching')
    await expect(corner(page)).toBeVisible()
  })
})

// contracts/terminal.md.
test.describe('in the terminal (16)', () => {
  const found = (page: Page) => page.evaluate((key) => localStorage.getItem(key), FOUND_KEY)

  /** Nothing in the console names it: not `ls`, `help`, the chips or Tab (SC-003). */
  async function noTrace(page: Page) {
    for (const command of ['help', 'ls', 'cd extras', 'ls -a', 'cd ..']) await run(page, command)
    await page.getByRole('textbox', { name: 'Command' }).fill('cat .')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('textbox', { name: 'Command' })).toHaveValue('cat .')
    expect(await terminal(page).innerHTML()).not.toMatch(/planet[-_ ]?404|--really/i)
    await run(page, 'whoami --really')
    await expect(lastBlock(page)).toContainText('not yet… keep exploring')
  }

  /** `open`, from the console to the card. */
  async function openIt(page: Page) {
    await send(page, 'open .planet-404')
    await expect(lastBlock(page)).toContainText('› AUTOPILOT ENGAGED')
    await poweredOff(page)
    expect(await found(page)).toBeNull()
    await stepUntilAttr(page, 'data-journey', 'landed')
    await expect(flightHud(page)).toHaveAttribute('data-at', PLANET)
    await expect(page.getByRole('dialog', { name: 'Lost & found' })).toBeVisible()
    await expect(page).toHaveURL(/\/system$/)
    expect(await found(page)).toBe('1')
  }

  test('in flight: no trace but ls -a; open flies there; then the secret command', async ({
    page,
    isMobile,
  }) => {
    test.setTimeout(300_000)
    await flyPaused(page)
    await open(page)
    await noTrace(page)
    await run(page, 'ls -a')
    await expect(lastBlock(page).getByRole('button', { name: '.planet-404' })).toBeVisible()
    await run(page, 'cd .planet-404')
    await expect(lastBlock(page)).toContainText('is not a folder')
    await openIt(page)
    await page.clock.runFor(2000)
    await expect(page.locator('#announcer')).toHaveText(
      'Planet 404 found. Its patch is in the corner now.',
    )

    await open(page)
    if (isMobile) await chip(page, 'whoami --really').click()
    else await run(page, 'whoami --really')
    for (const { text } of offCv) await expect(lastBlock(page)).toContainText(text)
    await run(page, 'ls')
    await expect(lastBlock(page)).not.toContainText('404')
    await send(page, 'open .planet-404')
    await expect(lastBlock(page)).toContainText('› YOU ARE HERE')
    await poweredOff(page)
    await expect(page.getByRole('dialog', { name: 'Lost & found' })).toBeVisible()
  })

  test('from the hero, by a launch; the hero never offers it again', async ({ page }) => {
    test.setTimeout(300_000)
    await page.clock.install({ time: TEST_DATE })
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
    await pauseClock(page)
    await open(page)
    await openIt(page)
    expect(
      await page.evaluate(() => Object.values(localStorage).concat(location.href).join(' ')),
    ).not.toContain('planet-404')
    await page.keyboard.press('Escape')
    await stepUntilAttr(page, 'data-journey', 'approaching')
    await page.clock.resume()
    await page.goBack()
    const layer = page.locator('.universe-layer')
    await expect(layer).toHaveAttribute('data-scene', 'observatory', { timeout: 15_000 })
    await expect(page.getByRole('button', { name: /Launch/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /Continue/ })).toHaveCount(0)
  })

  test('on a plain page: cat reads it and finds it, open says there is no way', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
    const asked = recordRequests(page)
    await page.goto('/about')
    await open(page)
    // With the terminal's own step, which Back leaves ahead.
    const before = await place(page)
    await noTrace(page)
    await send(page, 'open .planet-404')
    await expect(lastBlock(page)).toContainText('Try cat .planet-404')
    await run(page, 'cat .planet-404')
    expect(await found(page)).toBe('1')
    for (const { text } of offCv) await expect(lastBlock(page)).toContainText(text)
    await expect(terminal(page).getByRole('status')).toHaveText('Planet 404 found.')
    // SC-004: nothing that leaves the browser says so.
    expect(asked.filter((url) => /404|found/i.test(new URL(url).pathname))).toEqual([])
    const file = page.waitForEvent('download')
    await lastBlock(page).getByRole('link', { name: 'Download the patch as PNG' }).click()
    expect((await file).suggestedFilename()).toBe('planet-404-patch.png')
    await expect(terminal(page)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(terminal(page)).toHaveCount(0)
    expect(await place(page)).toBe(before)
    // Found for good: another day, its command answers.
    await page.reload()
    await open(page)
    await run(page, 'whoami --really')
    for (const { text } of offCv) await expect(lastBlock(page)).toContainText(text)
  })
})

test('no list names it (9)', async ({ page, request }) => {
  for (const path of ['/sitemap.xml', '/system', '/robots.txt'])
    expect(await (await request.get(path)).text(), path).not.toMatch(/planet[-_ ]?404/i)
  await page.goto('/extras/extra-4')
  await expect(page.locator('main')).toContainText('an odd signal beyond the heliopause')
})
