import type { Page } from '@playwright/test'
import { HELD_BACK } from './support/flight.ts'
import {
  announcer,
  brightStars,
  expectHill,
  expectSky,
  goIn,
  layer,
  lightAt,
  NIGHT,
  openHill,
  recordSkyFiles,
  sign,
  skyArea,
  skyHud,
} from './support/sky.ts'
import { expect, flightHud, launch, test } from './support/universe.ts'

// Feature 009, US1: from the hill to tonight's sky and back (quickstart 3 to 12 and 22).
test.describe.configure({ timeout: 90_000 })
test.use({ testDate: NIGHT, timezoneId: 'Europe/Madrid' })

const length = (page: Page) => page.evaluate(() => history.length)

test('nothing of the sky is asked for until somebody heads there, and never a permission (SC-004, SC-006)', async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(() => {
    Object.assign(window, { __asked: 0 })
    const ask = () => void (window as unknown as { __asked: number }).__asked++
    Geolocation.prototype.getCurrentPosition = ask
    Geolocation.prototype.watchPosition = () => (ask(), 0)
  })
  const files = recordSkyFiles(page)
  await openHill(page)
  await page.waitForLoadState('networkidle')
  expect(files).toEqual([])
  await expect(sign(page)).toHaveText('Tonight’s sky over Madrid →')
  await expect(sign(page)).toHaveAttribute('href', '/sky')

  if (isMobile) await sign(page).tap()
  else {
    // Pointing is enough, at the sign or at the observatory.
    await page.locator('.sky-dome').hover()
    await expect(sign(page)).toHaveAttribute('data-lit', '')
    await expect.poll(() => files.length).toBeGreaterThan(0)
    await page.mouse.move(300, 60)
    await expect(sign(page)).not.toHaveAttribute('data-lit')
    await sign(page).click()
  }
  await expectSky(page)
  expect(files.length).toBeGreaterThan(0)
  expect(await page.evaluate(() => (window as unknown as { __asked: number }).__asked)).toBe(0)
})

test('the turn: the address follows, the hill stands still, and four ways lead back (K1, K3, K4)', async ({
  page,
  isMobile,
}) => {
  await openHill(page)
  const entries = await length(page)
  // The ground right of the door: nothing of the page or the sky lies over it.
  const { width, height } = page.viewportSize()!
  const ground = isMobile
    ? { x: width * 0.55, y: height * 0.745, width: 40, height: 14 }
    : { x: width * 0.5, y: height * 0.875, width: 160, height: 14 }
  const hill = () => page.screenshot({ clip: ground })
  const before = await hill()

  await sign(page).press('Enter')
  await expect(layer(page)).toHaveAttribute('data-journey', 'turning')
  expect(before.equals(await hill())).toBe(true)
  await expect(page.getByRole('button', { name: /Observatory$/ })).toBeVisible()
  await expectSky(page)
  expect(before.equals(await hill())).toBe(true)
  await expect(page).toHaveTitle(/Tonight’s sky/)
  await expect(announcer(page)).toHaveText('Tonight’s sky from Madrid')
  await expect(page.locator('#main')).toHaveJSProperty('inert', true)
  expect(await length(page)).toBe(entries + 1)

  await page.keyboard.press('Escape')
  await expectHill(page)
  await expect(announcer(page)).toHaveText('Observatory.')
  await expect(skyHud(page)).toHaveCount(0)
  await expect(page.locator('#main')).toHaveJSProperty('inert', false)

  await goIn(page)
  await page.getByRole('button', { name: /Observatory$/ }).click()
  await expectHill(page)
  await goIn(page)
  await page.locator('.sky-hud .sky-dome').click()
  await expectHill(page)
  await goIn(page)
  await page.goBack()
  await expectHill(page)
  // Each way back took its entry away again.
  expect(await length(page)).toBe(entries + 1)
})

test('Esc in the middle turns back, and the address never changed (K2)', async ({ page }) => {
  await openHill(page)
  const entries = await length(page)
  await sign(page).press('Enter')
  await expect(layer(page)).toHaveAttribute('data-journey', 'turning')
  await page.keyboard.press('Escape')
  await expectHill(page)
  expect(await length(page)).toBe(entries)
})

for (const [zone, city, date, caption] of [
  ['Europe/Madrid', 'Madrid', NIGHT, null],
  ['America/La_Paz', 'La Paz', Date.parse('2027-01-20T16:00:00Z'), 'showing tonight at 22:00'],
  ['Australia/Sydney', 'Sydney', Date.parse('2027-01-20T12:00:00Z'), null],
] as const)
  test.describe(city, () => {
    test.use({ testDate: date, timezoneId: zone })

    test('ten bright stars stand where they are in the real sky (SC-001, SC-002)', async ({
      page,
    }) => {
      // Reduced motion: no twinkling, and the sky of the moment it opened.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await openHill(page)
      await goIn(page)
      const strip = page.getByRole('region', { name: 'Sky controls' })
      await expect(strip).toContainText(`Tonight’s sky from ${city}`)
      if (caption) await expect(strip).toContainText(caption)
      else await expect(strip).not.toContainText('22:00')
      // La Paz is four hours behind Greenwich: 22:00 there.
      const shown = caption ? Date.parse('2027-01-21T02:00:00Z') : date
      const stars = brightStars(page, zone, shown, 10)
      expect(stars).toHaveLength(10)
      // 4 px is less than half a degree at the middle of the picture.
      for (const light of await lightAt(page, stars, 4)) expect(light).toBeGreaterThan(110)
    })
  })

test('an hour later the sky has moved on', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openHill(page)
  await goIn(page)
  const later = NIGHT + 3_600_000
  const lit = async (time: number) =>
    (await lightAt(page, brightStars(page, 'Europe/Madrid', time, 10), 4)).filter(
      (light) => light > 110,
    ).length
  expect(await lit(NIGHT)).toBe(10)
  expect(await lit(later)).toBeLessThan(6)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => {
    const now = Date.now.bind(Date)
    window.Date = new Proxy(Date, {
      get: (target, key, receiver) =>
        key === 'now' ? () => now() + 3_600_000 : (Reflect.get(target, key, receiver) as unknown),
    })
  })
  await expect.poll(() => lit(later)).toBeGreaterThanOrEqual(9)
})

test('the sign has the same place with reduced motion as without', async ({ page }) => {
  const box = async () => {
    await openHill(page)
    return sign(page).boundingBox()
  }
  const moving = (await box())!
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const still = (await box())!
  for (const side of ['x', 'y', 'width', 'height'] as const)
    expect(Math.abs(moving[side] - still[side])).toBeLessThanOrEqual(1)
  // On the picture, and beside the telescope rather than over it.
  const { width } = page.viewportSize()!
  const dome = (await page.locator('.sky-dome').boundingBox())!
  expect(still.x).toBeGreaterThanOrEqual(0)
  expect(still.x + still.width).toBeLessThanOrEqual(width)
  expect(still.y + still.height <= dome.y || still.x + still.width <= dome.x + dome.width / 2).toBe(
    true,
  )
})

test('reduced motion: nothing slides, and the sky holds still (SC-010)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openHill(page)
  await goIn(page)
  await page.waitForTimeout(500)
  const first = await page.screenshot()
  await page.waitForTimeout(10_000)
  expect(first.equals(await page.screenshot())).toBe(true)
  await page.keyboard.press('Escape')
  await expectHill(page)
})

test('in and back ten times leaves nothing behind (SC-008)', async ({ page, three }) => {
  test.slow()
  await openHill(page)
  await goIn(page)
  await page.keyboard.press('Escape')
  await expectHill(page)
  const once = await three.memory()
  for (let i = 0; i < 9; i++) {
    await goIn(page)
    await page.keyboard.press('Escape')
    await expectHill(page)
  }
  expect(await three.memory()).toEqual(once)
  expect(await three.renderers()).toBe(1)
  await expect(page.locator('.universe-sky')).toHaveJSProperty('width', 0)
  // The name's loop goes on.
  await expect(page.locator('.hero')).toHaveAttribute('data-phase', 'pull', { timeout: 30_000 })
})

test.describe('when its files are late or gone (K14)', () => {
  test.use({
    allowedConsoleErrors: [new RegExp(`${HELD_BACK.source}|Failed to load|ChunkLoadError`)],
  })

  /** Answers the files of the sky's screen as `how` says; every other file is untouched. */
  async function holdSky(page: Page, how: () => 'wait' | 'abort' | 'go') {
    const waiting: (() => void)[] = []
    await page.route('**/_next/static/chunks/*.js', async (route) => {
      const response = await route.fetch()
      const body = await response.text()
      if (body.includes('sp:sky-screen')) {
        if (how() === 'abort') return route.abort()
        if (how() === 'wait') await new Promise<void>((resolve) => waiting.push(resolve))
      }
      await route.fulfill({ response, body }).catch(() => {})
    })
    return () => waiting.forEach((go) => go())
  }

  test('late: the sign says so, and Launch forgets it', async ({ page }) => {
    const release = await holdSky(page, () => 'wait')
    await openHill(page)
    await sign(page).press('Enter')
    await expect(sign(page)).toHaveText('Loading the sky over Madrid →')
    await expect(sign(page)).toHaveAttribute('aria-busy', 'true')
    await expect(announcer(page)).toHaveText('Loading the sky')
    await launch(page)
    await expect(layer(page)).toHaveAttribute('data-journey', /warping|flying/)
    release()
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 30_000 })
    await expect(skyHud(page)).toHaveCount(0)
    await expect(page).toHaveURL(/\/system$/)
  })

  test('gone: its page with a message; "try again" draws it, and Launch still works', async ({
    page,
  }) => {
    let broken = true
    await holdSky(page, () => (broken ? 'abort' : 'go'))
    await openHill(page)
    await sign(page).press('Enter')
    const alert = page.getByRole('alert').filter({ hasText: 'The sky couldn’t be drawn.' })
    await expect(alert).toBeVisible()
    await expect(page).toHaveURL(/\/sky$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Tonight’s sky' })).toBeVisible()
    // The sign is gone: the focus goes on at the page's heading.
    await expect(page.getByRole('heading', { level: 1, name: 'Tonight’s sky' })).toBeFocused()
    broken = false
    await alert.getByRole('button', { name: 'try again' }).click()
    await expectSky(page)
    await expect(alert).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expectHill(page)
    await launch(page)
    await expect(layer(page)).toHaveAttribute('data-journey', /warping|flying/)
  })
})

test('the terminal waits for the turn, and the sky holds still behind it', async ({ page }) => {
  await openHill(page)
  await goIn(page)
  await page
    .locator('.sky-hud')
    .getByRole('button', { name: /Terminal/ })
    .click()
  await expect(page.getByRole('dialog', { name: /terminal/i })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: /terminal/i })).toHaveCount(0)
  // The same Esc doesn't leave the sky too.
  await expect(skyHud(page)).toHaveAttribute('data-journey', 'sky')
  await expect(skyArea(page)).toBeVisible()
})
