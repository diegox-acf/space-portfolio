import type { Page } from '@playwright/test'
import { HELD_BACK } from './support/flight.ts'
import { choose, menu, menuButton } from './support/menu.ts'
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
  turnHalfway,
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
  // Nor later, when the page has nothing else to do.
  await page.waitForTimeout(2000)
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
  // Plain ground: nothing of the page or the sky lies over it, and the hill's rim stays clear of it.
  // On the landing page the hill still follows the depth effect, which ends during the turn (D-145).
  const { width, height } = page.viewportSize()!
  const ground = isMobile
    ? { x: width * 0.6, y: height * 0.762, width: 40, height: 14 }
    : { x: width * 0.5, y: height * 0.875, width: 160, height: 14 }
  const hill = () => page.screenshot({ clip: ground })
  const before = await hill()

  await turnHalfway(page)
  expect(before.equals(await hill())).toBe(true)
  // The sky waits beside the picture, and the page is no wider for it: the bar stays where it is.
  expect(await page.evaluate(() => innerWidth)).toBe(width)
  await expect(page.getByRole('button', { name: /Observatory$/ })).toBeInViewport({ ratio: 1 })
  await expect(menuButton(page)).toBeInViewport({
    ratio: 1,
  })
  await page.clock.resume()
  await expectSky(page)
  expect(before.equals(await hill())).toBe(true)
  // The depth effect is off here (D-145): the observatory doesn't drift, nor follow the mouse.
  const dome = () => page.locator('.sky-hud .sky-dome').getAttribute('style')
  const stands = await dome()
  if (!isMobile) await page.mouse.move(60, 200)
  await page.waitForTimeout(700)
  expect(await dome()).toBe(stands)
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
  await turnHalfway(page)
  await page.keyboard.press('Escape')
  await page.clock.resume()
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

test('reduced motion: the sky holds still (SC-010)', async ({ page }) => {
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

test('in and back ten times leaves nothing behind (SC-008)', async ({ page, three, isMobile }) => {
  test.skip(isMobile, 'the same code as on a laptop')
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
  await expect(page.locator('.hero')).not.toHaveAttribute('data-phase', 'pull', { timeout: 30_000 })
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
    // The files have come meanwhile, and nobody waits for them.
    await page.waitForTimeout(1000)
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
  await turnHalfway(page)
  await page.keyboard.press('Control+Backquote')
  await page.clock.runFor(200)
  await expect(page.getByRole('dialog', { name: /terminal/i })).toHaveCount(0)
  await page.clock.resume()
  await expectSky(page)
  await choose(page, 'Terminal')
  await expect(page.getByRole('dialog', { name: /terminal/i })).toBeVisible()
  const picture = () =>
    page.locator('.universe-sky').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL())
  const held = await picture()
  await page.waitForTimeout(1500)
  expect((await picture()) === held).toBe(true)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: /terminal/i })).toHaveCount(0)
  // The same Esc doesn't leave the sky too.
  await expect(skyHud(page)).toHaveAttribute('data-journey', 'sky')
  await expect(skyArea(page)).toBeVisible()
})

// What everybody can read and reach (T057; FR-004, FR-031, SC-012; quickstart 23 and 24).
test.describe('at every size', () => {
  /** The hero's texts and buttons that the sign lies over. */
  const covered = (page: Page) =>
    page.locator('.hero').evaluate((hero) => {
      const box = document.querySelector('.sky-sign')!.getBoundingClientRect()
      const over = (at: DOMRect) =>
        Math.min(at.right, box.right) - Math.max(at.left, box.left) > 1 &&
        Math.min(at.bottom, box.bottom) - Math.max(at.top, box.top) > 1
      const found: string[] = []
      const words = document.createTreeWalker(hero, NodeFilter.SHOW_TEXT)
      for (let node = words.nextNode(); node; node = words.nextNode()) {
        if (!node.textContent!.trim() || node.parentElement!.closest('.sky-sign, .sr-only'))
          continue
        const range = document.createRange()
        range.selectNodeContents(node)
        if ([...range.getClientRects()].some(over)) found.push(node.textContent!.trim())
      }
      for (const button of hero.querySelectorAll('.hero-actions :is(a, button)'))
        if (over(button.getBoundingClientRect())) found.push(button.textContent!.trim())
      return found
    })

  /** The sign follows a new window size a frame or two later: wait until it has stopped. */
  const placed = (page: Page) =>
    sign(page).evaluate(async (link) => {
      const frame = () => new Promise((next) => requestAnimationFrame(next))
      let still = 0
      for (let last = ''; still < 6;) {
        await frame()
        still = link.style.translate === last ? still + 1 : 0
        last = link.style.translate
      }
    })

  test('the sign lies over none of the hero’s texts and buttons', async ({ page, isMobile }) => {
    await openHill(page)
    const sizes = isMobile
      ? [
          [320, 568],
          [360, 640],
          [375, 667],
          [360, 740],
          [390, 844],
        ]
      : [
          // 1280 × 800 at 400 % and 200 %, a tablet, a low window and a big one.
          [320, 200],
          [640, 400],
          [768, 1024],
          [1280, 640],
          [1920, 1080],
        ]
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width: width!, height: height! })
      await placed(page)
      const size = `${width} × ${height}`
      await expect(sign(page), size).toBeInViewport({ ratio: 1 })
      expect(await covered(page), size).toEqual([])
    }
  })

  test.describe('a long city name', () => {
    test.use({ timezoneId: 'Antarctica/DumontDUrville' })

    test('the landing page is never wider than a phone, also while the sign comes', async ({
      page,
      isMobile,
    }) => {
      test.skip(!isMobile, 'a laptop’s window doesn’t grow with the page')
      await page.addInitScript(() => {
        const seen = Object.assign(window, { widest: 0 })
        const look = () => {
          seen.widest = Math.max(seen.widest, innerWidth)
          requestAnimationFrame(look)
        }
        // The first page is empty, and as wide as a phone draws a page without a size of its own.
        addEventListener('DOMContentLoaded', look)
      })
      await openHill(page)
      const widest = () => page.evaluate(() => (window as unknown as { widest: number }).widest)
      expect(await widest()).toBe(page.viewportSize()!.width)
    })
  })

  /** The controls in the order Tab meets them, from the sky on and round to it again. */
  const ORDER = ['use my location', 'Diegox Observatory', 'Mute', 'Menu']

  test('400 % zoom: the sky keeps a third, and Tab shows every control in full', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a zoomed laptop')
    await page.setViewportSize({ width: 320, height: 200 })
    await openHill(page)
    await goIn(page)
    const strip = (await page.locator('.sky-strip').boundingBox())!
    expect(strip.height).toBeLessThanOrEqual(200 * (2 / 3))
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    const focused = page.locator(':focus')
    /** How much of it `box` cuts off; 0 is none. */
    const cut = (box: string) =>
      focused.evaluate((element, selector) => {
        const { top, bottom } = element.getBoundingClientRect()
        const around = document.querySelector(selector)!.getBoundingClientRect()
        return Math.min(bottom, around.bottom) - Math.max(top, around.top) - (bottom - top)
      }, box)
    await page.keyboard.press('Tab')
    await expect(focused).toHaveAccessibleName('use my location')
    expect(await cut('.sky-strip')).toBeGreaterThan(-1)
    await expect(page.locator('.sky-hud .flight-bar button')).toHaveCount(3)
    for (const button of await page.locator('.sky-hud .flight-bar button').all()) {
      const { y, height } = (await button.boundingBox())!
      expect(y + height).toBeLessThanOrEqual(strip.y)
    }
    // And the menu's, which scrolls inside itself (feature 013, ME6).
    await menuButton(page).focus()
    await page.keyboard.press('Enter')
    const count = await menu(page).locator('.menu-entries :is(button, input)').count()
    for (let i = 0; i < count; i++) {
      await expect(menu(page).locator(':focus')).toHaveCount(1)
      expect(await cut('.menu'), `entry ${i + 1}`).toBeGreaterThan(-1)
      await page.keyboard.press('Tab')
    }
  })

  test('Tab meets every control once, in the order they stand', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a keyboard')
    await openHill(page)
    await goIn(page)
    await page.keyboard.press('Tab')
    await expect(page.locator(':focus')).toHaveAccessibleName(ORDER[0]!)
    await skyArea(page).focus()
    for (const name of ORDER.slice(1).reverse()) {
      await page.keyboard.press('Shift+Tab')
      await expect(page.locator(':focus')).toHaveAccessibleName(name)
    }
  })

  test('every text over the sky has a ground of its own, with enough contrast', async ({
    page,
  }) => {
    await openHill(page)
    await goIn(page)
    const ratios = await skyHud(page).evaluate((hud) => {
      const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
      /** Any CSS colour as red, green, blue and alpha. */
      const read = (colour: string) => {
        g.clearRect(0, 0, 1, 1)
        g.fillStyle = colour
        g.fillRect(0, 0, 1, 1)
        return [...g.getImageData(0, 0, 1, 1).data]
      }
      const light = (rgb: number[]) => {
        const [r, green, b] = rgb.map((v) => {
          const share = v / 255
          return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * r! + 0.7152 * green! + 0.0722 * b!
      }
      const found: [string, number][] = []
      const words = document.createTreeWalker(hud, NodeFilter.SHOW_TEXT)
      for (let node = words.nextNode(); node; node = words.nextNode()) {
        const parent = node.parentElement!
        const text = node.textContent!.trim()
        if (!text || parent.closest('.sr-only, [hidden]') || !parent.getClientRects().length)
          continue
        let ground: Element | null = parent
        while (
          ground &&
          ground !== hud &&
          read(getComputedStyle(ground).backgroundColor)[3] !== 255
        )
          ground = ground.parentElement
        if (!ground || ground === hud) found.push([text, 0])
        else {
          const [a, b] = [getComputedStyle(parent).color, getComputedStyle(ground).backgroundColor]
            .map((colour) => light(read(colour).slice(0, 3)))
            .sort((x, y) => y - x)
          found.push([text, (a! + 0.05) / (b! + 0.05)])
        }
      }
      return found
    })
    expect(ratios.length).toBeGreaterThan(5)
    expect(ratios.filter(([, ratio]) => ratio < 4.5)).toEqual([])
  })

  for (const [zone, city] of [
    ['Antarctica/DumontDUrville', 'Dumont d’Urville'],
    ['UTC', 'Greenwich'],
  ] as const)
    test.describe(zone, () => {
      test.use({ timezoneId: zone })
      test(`${city} fits, and pushes nothing out`, async ({ page, isMobile }) => {
        await page.setViewportSize(
          isMobile ? { width: 320, height: 640 } : { width: 768, height: 700 },
        )
        await openHill(page)
        await expect(sign(page)).toHaveAccessibleName(`Tonight’s sky over ${city}`)
        await placed(page)
        await expect(sign(page)).toBeInViewport({ ratio: 1 })
        expect(await covered(page)).toEqual([])
        await goIn(page)
        await expect(page.locator('.sky-caption')).toContainText(`Tonight’s sky from ${city}`)
        const out = await page.locator('.sky-strip').evaluate((strip) => {
          const box = strip.getBoundingClientRect()
          return [...strip.querySelectorAll('.sky-caption, button, .sky-compass')]
            .filter((part) => {
              const { left, right, top, bottom } = part.getBoundingClientRect()
              return left < 0 || right > innerWidth || top < box.top - 1 || bottom > box.bottom + 1
            })
            .map((part) => part.textContent)
        })
        expect(out).toEqual([])
      })
    })
})
