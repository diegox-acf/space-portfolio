import type { Page } from '@playwright/test'
import {
  announcer,
  brightStars,
  goIn,
  lightAt,
  NIGHT,
  openHill,
  skyArea,
  skyHud,
} from './support/sky.ts'
import { expect, test } from './support/universe.ts'

// Feature 009, US3: looking around (quickstart 15, 16 and 25; SC-005).
test.describe.configure({ timeout: 90_000 })
test.use({ testDate: NIGHT, timezoneId: 'Europe/Madrid' })

const ZONE = 'Europe/Madrid'
const button = (page: Page, way: string) => page.getByRole('button', { name: `Look ${way}` })
/** The brightest stars stand where the view says they are. */
async function expectView(page: Page, view: { turn?: number; up?: number }) {
  const stars = brightStars(page, ZONE, NIGHT, 6, view)
  expect(stars.length).toBeGreaterThan(3)
  await expect
    .poll(async () => (await lightAt(page, stars, 5)).filter((light) => light > 100).length)
    .toBe(stars.length)
}
/** Where the hill's things are: the observatory's area moves with them. */
const domeTop = (page: Page) =>
  page.locator('.sky-hud .sky-dome').evaluate((dome) => dome.getBoundingClientRect().top)
const stripTop = (page: Page) =>
  page.locator('.sky-strip').evaluate((strip) => strip.getBoundingClientRect().top)

test.describe('with reduced motion', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openHill(page)
    await goIn(page)
  })

  test('buttons: once round ends where it began, and to the top, all of it announced', async ({
    page,
  }) => {
    await expectView(page, {})
    const strip = await stripTop(page)
    const dome = await domeTop(page)
    await button(page, 'right').click()
    await expect(announcer(page)).toHaveText('Facing south-west, looking halfway up')
    await expectView(page, { turn: 30 })
    for (let i = 0; i < 11; i++) await button(page, 'right').click()
    await expectView(page, { turn: 360 })
    expect(await domeTop(page)).toBe(dome)

    await button(page, 'up').click()
    await expectView(page, { up: 20 })
    expect(await domeTop(page)).toBeGreaterThan(dome + 50)
    for (let i = 0; i < 4; i++) await button(page, 'up').click()
    await expect(announcer(page)).toHaveText('This is the top of the sky')
    await expect(page.locator('.sky-strip')).toHaveAttribute('data-raised', '')
    await expectView(page, { up: 90 })
    expect(await stripTop(page)).toBe(strip)
    for (let i = 0; i < 5; i++) await button(page, 'down').click()
    await expect(page.locator('.sky-strip')).not.toHaveAttribute('data-raised')
    await expectView(page, {})
  })

  test('the keyboard alone does the same', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a laptop’s keyboard')
    await expect(skyArea(page)).toBeFocused()
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft')
    await expect(announcer(page)).toHaveText('Facing east, looking halfway up')
    await page.keyboard.press('ArrowUp')
    await expectView(page, { turn: -90, up: 20 })
    // The buttons come after the bar and the sky.
    for (const name of ['Look left', 'Look right', 'Look up', 'Look down']) {
      await page.keyboard.press('Tab')
      await expect(page.getByRole('button', { name })).toBeFocused()
    }
    await page.keyboard.press('Tab')
    const box = page.getByRole('checkbox', { name: 'Constellations' })
    await expect(box).toBeFocused()
    await page.keyboard.press('Space')
    await expect(box).not.toBeChecked()
  })

  test('another window size keeps the direction', async ({ page, isMobile }) => {
    await button(page, 'right').click()
    await button(page, 'up').click()
    await expectView(page, { turn: 30, up: 20 })
    await page.setViewportSize(
      isMobile ? { width: 844, height: 390 } : { width: 1000, height: 700 },
    )
    await expectView(page, { turn: 30, up: 20 })
    await page.setViewportSize(
      isMobile ? { width: 360, height: 740 } : { width: 1600, height: 900 },
    )
    await expectView(page, { turn: 30, up: 20 })
  })
})

test('a drag follows the hand, up too, and a press on the observatory that moves isn’t a way out', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'a mouse')
  await openHill(page)
  await goIn(page)
  await page.mouse.move(500, 300)
  await page.mouse.down()
  await page.mouse.move(400, 300, { steps: 5 })
  // Held still before letting go: no glide.
  await page.waitForTimeout(150)
  await page.mouse.up()
  await expect(announcer(page)).toHaveText(/^Facing south, |^Facing south-west, /)
  const dome = await domeTop(page)
  await page.mouse.move(500, 300)
  await page.mouse.down()
  await page.mouse.move(500, 420, { steps: 5 })
  await page.waitForTimeout(150)
  await page.mouse.up()
  expect(await domeTop(page)).toBeGreaterThan(dome + 60)
  await page.mouse.move(500, 420)
  await page.mouse.down()
  await page.mouse.move(500, 250, { steps: 5 })
  await page.waitForTimeout(150)
  await page.mouse.up()
  await expect.poll(() => domeTop(page)).toBe(dome)

  const box = (await page.locator('.sky-hud .sky-dome').boundingBox())!
  await page.mouse.move(box.x + 30, box.y + 40)
  await page.mouse.down()
  await page.mouse.move(box.x - 60, box.y + 40, { steps: 5 })
  await page.mouse.up()
  await expect(skyHud(page)).toHaveAttribute('data-journey', 'sky')
})

test('a swipe turns the sky and glides on; two fingers don’t', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a finger')
  await openHill(page)
  await goIn(page)
  const cdp = await page.context().newCDPSession(page)
  const touch = (type: string, ...points: [number, number][]) =>
    cdp.send('Input.dispatchTouchEvent', {
      type: type as 'touchStart',
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    })
  await touch('touchStart', [300, 300])
  for (let x = 280; x >= 100; x -= 20) await touch('touchMove', [x, 300])
  await touch('touchEnd')
  await expect(announcer(page)).toHaveText(/^Facing (south-west|west), looking/)
  const facing = () => page.locator('#sky-facing').textContent()
  const before = await facing()
  await touch('touchStart', [150, 300], [250, 300])
  for (let i = 1; i <= 6; i++) await touch('touchMove', [150 - i * 10, 300], [250 + i * 10, 300])
  await touch('touchEnd')
  await page.waitForTimeout(300)
  expect(await facing()).toBe(before)
})

test('names come while the view moves and go after it rests; the switch takes lines and names away', async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openHill(page)
  await goIn(page)
  /** How many pixels of the sky's canvas have anything on them: a name has hundreds, and the stars'
   *  own way in a few seconds changes about fifty. */
  const ink = () =>
    page.locator('.universe-sky').evaluate((element) => {
      const canvas = element as HTMLCanvasElement
      const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
      let sum = 0
      for (let i = 3; i < data.length; i += 4) sum += data[i]! > 0 ? 1 : 0
      return sum
    })
  // The sky came without a move, so no name shows yet.
  await page.waitForTimeout(500)
  const resting = await ink()
  await button(page, 'left').click()
  await button(page, 'right').click()
  await expect.poll(ink).toBeGreaterThan(resting + 500)
  await expect.poll(ink).toBeLessThan(resting + 150)

  if (!isMobile) {
    // Orion: a mouse that rests on it brings its name back, and leaving takes it away.
    const [orion] = brightStars(page, ZONE, NIGHT, 1, {}, [83.8, -0.5])
    await page.mouse.move(orion!.x + 10, orion!.y)
    await expect.poll(ink).toBeGreaterThan(resting + 200)
    await page.mouse.move(orion!.x, 20)
    await expect.poll(ink).toBeLessThan(resting + 150)
  }
  const box = page.getByRole('checkbox', { name: 'Constellations' })
  await box.locator('xpath=..').click()
  await expect(box).not.toBeChecked()
  await page.waitForTimeout(2200)
  expect(await ink()).toBeLessThan(resting - 500)
  await expectView(page, {})
})

test('forced colours: the sky still covers the page under it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' })
  await openHill(page)
  await goIn(page)
  await expect(page.locator('.universe-scene')).toHaveCSS('background-image', /linear-gradient/)
  for (const way of ['left', 'right', 'up', 'down'] as const)
    await expect(button(page, way)).toBeVisible()
  await expect(page.getByRole('checkbox', { name: 'Constellations' })).toBeChecked()
})
