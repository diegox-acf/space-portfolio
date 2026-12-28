import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { motion } from '../../tokens/generated/tokens.ts'
import {
  angle,
  docked,
  expectLook,
  expectOnTop,
  lookNow,
  nose,
  stamps,
  trail,
  undocked,
  waitForCursor,
} from './support/cursor.ts'
import { HELD_BACK } from './support/flight.ts'
import { rememberPlain } from './support/plain.ts'
import { commandLine, open, run, terminal } from './support/terminal.ts'
import { expect, readManifest, test, waitForUniverse } from './support/universe.ts'

// Feature 008, US1 and US2: the rocket on every page, and its switch (quickstart 1 to 14).
const REST = motion.cursor.rest
const shipSwitch = (page: Page) => page.getByRole('switch', { name: 'Ship cursor' })

/** A plain page with the rocket listening. */
async function openPlain(page: Page, path = '/about') {
  await rememberPlain(page)
  await page.goto(path)
  await waitForCursor(page)
}
/** The site's scripts and styles as they arrive: their names say nothing about what is in them. */
function chunkBodies(page: Page): Promise<string>[] {
  const bodies: Promise<string>[] = []
  page.on('response', (response) => {
    if (response.url().includes('/_next/static/chunks/'))
      bodies.push(response.text().catch(() => ''))
  })
  return bodies
}
async function expectNotFetched(bodies: Promise<string>[]) {
  const loaded = (await Promise.all(bodies)).filter(Boolean)
  expect(loaded.length).toBeGreaterThan(3)
  expect(loaded.filter((body) => body.includes('ship-cursor'))).toHaveLength(0)
}
/** The middle of an element, scrolled into view. */
async function middle(page: Page, selector: string) {
  const element = page.locator(selector).first()
  await element.scrollIntoViewIfNeeded()
  const box = (await element.boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

test.describe('with a mouse', () => {
  test.skip(({ isMobile }) => isMobile, 'a phone has no pointer')

  test('it flies nose first with a trail, then settles as an arrow (quickstart 1)', async ({
    page,
  }) => {
    await openPlain(page)
    // Before the first movement nobody knows where the mouse is.
    expect(await lookNow(page)).toBe('system')
    await page.mouse.move(200, 600)
    expect(await lookNow(page)).toBe('rocket')
    // Read in the page at every frame: a slow machine would miss it from here.
    await page.evaluate(() => {
      const seen = { ahead: 180, dots: 0 }
      Object.assign(window, { __seen: seen })
      const look = () => {
        const ship = document.querySelector('.cursor-ship')!
        const { a, b } = new DOMMatrix(getComputedStyle(ship).transform)
        seen.ahead = Math.min(seen.ahead, Math.abs((Math.atan2(b, a) * 180) / Math.PI))
        const dots = [...document.querySelectorAll<SVGElement>('.cursor-dot')]
        seen.dots = Math.max(seen.dots, dots.filter((dot) => Number(dot.style.opacity) > 0).length)
        requestAnimationFrame(look)
      }
      look()
    })
    for (let i = 1; i <= 25; i++) {
      await page.mouse.move(200 + i * 40, 600)
      await page.waitForTimeout(12)
    }
    const seen = await page.evaluate(
      () => (window as unknown as { __seen: { ahead: number; dots: number } }).__seen,
    )
    expect(seen.ahead).toBeLessThan(25)
    expect(seen.dots).toBeGreaterThan(2)
    await expect.poll(async () => Math.abs((await angle(page)) - REST)).toBeLessThan(0.5)
    await expect.poll(() => trail(page)).toBe(0)
  })

  for (const zoom of [1, 2, 4])
    test(`the nose is on the mouse at ${zoom * 100} % zoom (quickstart 2, SC-001)`, async ({
      page,
    }) => {
      // A zoomed page is a smaller window with more dots per pixel.
      const [width, height] = [1280 / zoom, 800 / zoom]
      await page.setViewportSize({ width, height })
      const session = await page.context().newCDPSession(page)
      await session.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: zoom,
        mobile: false,
      })
      await openPlain(page)
      let worst = 0
      let measured = 0
      for (let i = 0; i < 50; i++) {
        const x = ((i * 37) % 50) * (width / 50) + 1.5
        const y = ((i * 23) % 50) * (height / 50) + 1.5
        await page.mouse.move(x, y)
        // Over a text field or outside there is nothing to measure.
        if ((await lookNow(page)) !== 'rocket') continue
        // Moving, and every few points at rest or docked.
        if (i % 10 === 0) await page.waitForTimeout(250)
        const at = await nose(page)
        measured++
        worst = Math.max(worst, Math.abs(at.x - x), Math.abs(at.y - y))
      }
      expect(measured).toBeGreaterThan(40)
      expect(worst).toBeLessThan(1)
    })

  test('moving adds no layout work, and once still it asks for no frames (quickstart 30, FR-022)', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const counted = { frames: 0 }
      Object.assign(window, { __counted: counted })
      const ask = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (run) => {
        counted.frames++
        return ask(run)
      }
    })
    const frames = () =>
      page.evaluate(() => (window as unknown as { __counted: { frames: number } }).__counted.frames)
    await openPlain(page)
    const session = await page.context().newCDPSession(page)
    await session.send('Performance.enable')
    const layouts = async () => {
      const { metrics } = await session.send('Performance.getMetrics')
      return metrics.find(({ name }) => name === 'LayoutCount')!.value
    }
    await page.mouse.move(100, 500)
    await page.waitForTimeout(300)
    const [laidOut, asked] = [await layouts(), await frames()]
    for (let i = 1; i <= 100; i++) await page.mouse.move(100 + i * 9, 500 + (i % 20) * 5)
    // It did fly, and the page was laid out for something else a few times at most.
    expect((await frames()) - asked).toBeGreaterThan(10)
    expect((await layouts()) - laidOut).toBeLessThan(15)

    await expect.poll(() => trail(page)).toBe(0)
    await page.waitForTimeout(1000)
    const still = await frames()
    await page.waitForTimeout(500)
    expect((await frames()) - still).toBe(0)
  })

  for (const path of ['/', '/projects/project-1'])
    test(`every control of ${path} docks the rocket (quickstart 3, SC-003)`, async ({ page }) => {
      test.slow()
      await openPlain(page, path)
      const { seen, missed } = await undocked(page, page.locator('body'))
      expect(seen).toBeGreaterThan(10)
      expect(missed).toEqual([])
    })

  test('a switched-off button does not dock it', async ({ page }) => {
    await openPlain(page)
    const at = await middle(page, 'header button')
    await page.mouse.move(at.x, at.y)
    expect(await docked(page)).toBe(true)
    await page
      .locator('header button')
      .first()
      .evaluate((b: HTMLButtonElement) => (b.disabled = true))
    await page.mouse.move(at.x + 1, at.y)
    // The mouse is on the same element: the change is seen a moment after the next click or key.
    await page.keyboard.press('Shift')
    await expect.poll(() => docked(page)).toBe(false)
    expect(await lookNow(page)).toBe('rocket')
  })

  test('clicks, selections, the context menu and the wheel work as before (quickstart 4)', async ({
    page,
  }) => {
    // A short window, so there is something to scroll.
    await page.setViewportSize({ width: 1280, height: 400 })
    await openPlain(page)
    const text = page.locator('main p:not(:has(a))').first()
    const box = (await text.boundingBox())!
    await page.mouse.move(box.x + 2, box.y + 8)
    await page.mouse.down()
    await page.mouse.move(box.x + Math.min(box.width - 4, 160), box.y + 8, { steps: 8 })
    expect(await lookNow(page)).toBe('rocket')
    await page.mouse.up()
    expect((await page.evaluate(() => String(getSelection()))).length).toBeGreaterThan(3)
    // Pressing on text is no press on a control: nothing is stamped.
    expect(await stamps(page)).toBe(0)

    await page.evaluate(() => {
      window.addEventListener('contextmenu', (event) => {
        document.body.dataset.menu = String(event.defaultPrevented)
        event.preventDefault()
      })
    })
    await page.mouse.click(box.x + 20, box.y + 8, { button: 'right' })
    await expect(page.locator('body')).toHaveAttribute('data-menu', 'false')

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await page.mouse.wheel(0, 300)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50)

    const link = await middle(page, '.site-footer a')
    await page.mouse.move(link.x, link.y)
    await page.mouse.down()
    expect(await stamps(page)).toBe(1)
    await page.mouse.up()
    await expect(page).toHaveURL(/\/contact$/)
  })

  test('a text field shows the system pointer, and so does a video (quickstart 5)', async ({
    page,
  }) => {
    await openPlain(page, '/dev/null')
    const field = await middle(page, 'main input')
    await page.mouse.move(field.x, field.y)
    expect(await lookNow(page)).toBe('system')
    await expect(page.locator('main input')).toHaveCSS('cursor', 'text')
    await page.mouse.move(field.x, field.y - 200)
    expect(await lookNow(page)).toBe('rocket')
    // The content has no clip yet, so one is put in.
    await page.evaluate(() => {
      const video = Object.assign(document.createElement('video'), { controls: true })
      document.querySelector('main')!.prepend(video)
    })
    const video = await middle(page, 'main video')
    await page.mouse.move(video.x, video.y)
    expect(await lookNow(page)).toBe('system')
  })

  test('over a scrollbar the system pointer shows (quickstart 5)', async ({
    playwright,
    baseURL,
  }) => {
    // The tests' browser hides scrollbars, so this one has a browser of its own.
    const browser = await playwright.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] })
    try {
      const page = await browser.newPage({ baseURL, viewport: { width: 1280, height: 400 } })
      await openPlain(page)
      const inner = await page.evaluate(() => {
        const scroller = document.createElement('div')
        scroller.style.cssText = 'height:120px;overflow-y:scroll'
        const tall = document.createElement('div')
        tall.style.height = '400px'
        scroller.append(tall)
        document.querySelector('main')!.prepend(scroller)
        const { left, right, top } = scroller.getBoundingClientRect()
        return { edge: left + scroller.clientWidth, right, y: top + 60 }
      })
      const own = await page.evaluate(() => ({
        edge: document.documentElement.clientWidth,
        right: window.innerWidth,
        y: 200,
      }))
      for (const { edge, right, y } of [inner, own]) {
        expect(right - edge, 'the bar has a width').toBeGreaterThan(8)
        await page.mouse.move(edge - 3, y)
        expect(await lookNow(page)).toBe('rocket')
        await page.mouse.move(edge + 3, y)
        expect(await lookNow(page)).toBe('system')
        await page.mouse.move(edge - 3, y)
        expect(await lookNow(page)).toBe('rocket')
      }
    } finally {
      await browser.close()
    }
  })

  test('the page moves under a still mouse: it docks and lets go (quickstart 6)', async ({
    page,
  }) => {
    await openPlain(page, '/')
    const link = page.locator('.site-footer a').first()
    await link.scrollIntoViewIfNeeded()
    const box = (await link.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    expect(await docked(page)).toBe(true)
    await page.evaluate(() => window.scrollBy({ top: -200, behavior: 'instant' }))
    await expect.poll(() => docked(page)).toBe(false)
    await page.evaluate(() => window.scrollBy({ top: 200, behavior: 'instant' }))
    await expect.poll(() => docked(page)).toBe(true)
  })

  test('leaving the window leaves nothing behind (quickstart 7)', async ({ page }) => {
    await openPlain(page)
    await page.mouse.move(100, 500)
    await page.mouse.move(700, 500, { steps: 20 })
    await expect.poll(() => trail(page), { intervals: [10] }).toBeGreaterThan(0)
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    expect(await lookNow(page)).toBe('system')
    expect(await trail(page)).toBe(0)
    await page.mouse.move(710, 505)
    expect(await lookNow(page)).toBe('rocket')
  })

  test('while the 3D loads the system pointer stays, then the rocket comes (quickstart 8, FR-007)', async ({
    page,
    request,
  }) => {
    // Its largest file waits, so the 3D is loading for sure while the mouse moves.
    const { files } = await readManifest(request)
    const largest = files.reduce((a, b) => (b.bytes > a.bytes ? b : a)).path
    let release = () => {}
    const released = new Promise<void>((resolve) => (release = resolve))
    await page.route(
      (url) => url.pathname === largest,
      async (route) => {
        await released
        await route.continue()
      },
    )
    await page.goto('/')
    await waitForUniverse(page, 'loading')
    await waitForCursor(page)
    await page.mouse.move(400, 700)
    await page.waitForTimeout(300)
    await expect(page.locator('html')).toHaveAttribute('data-universe', 'loading')
    expect(await lookNow(page)).toBe('system')
    release()
    await waitForUniverse(page, 'ready')
    // The mouse stands still: it looks again by itself.
    await expectLook(page, 'rocket')
  })

  test.describe('without its files', () => {
    test.use({ allowedConsoleErrors: [HELD_BACK] })
    test('the system pointer is simply there, and nothing is said (quickstart 9)', async ({
      page,
    }) => {
      let held = 0
      await page.route('**/_next/static/chunks/*.js', async (route) => {
        const response = await route.fetch()
        const own = (await response.text()).includes('"ship-cursor"')
        if (own) held++
        if (own) await route.abort()
        else await route.fulfill({ response })
      })
      await rememberPlain(page)
      await page.goto('/about')
      await expect.poll(() => held).toBeGreaterThan(0)
      await page.mouse.move(300, 300)
      await page.waitForTimeout(300)
      expect(await lookNow(page)).toBe('system')
      await expect(page.locator('[role=alert]:not(:empty)')).toHaveCount(0)
    })
  })

  test('the switch brings the system pointer back at once and for good (quickstart 10, SC-004)', async ({
    page,
  }) => {
    await openPlain(page)
    const at = await middle(page, '.cursor-switch')
    await page.mouse.move(at.x, at.y)
    expect(await docked(page)).toBe(true)
    const took = await page.evaluate(() => {
      const from = performance.now()
      document.querySelector<HTMLInputElement>('.cursor-switch input')!.click()
      return new Promise<number>((resolve) => {
        const look = () => {
          const gone =
            !document.documentElement.dataset.cursor && !document.querySelector('.ship-cursor')
          if (gone) resolve(performance.now() - from)
          else requestAnimationFrame(look)
        }
        look()
      })
    })
    expect(took).toBeLessThan(100)

    const loaded = chunkBodies(page)
    for (const next of ['/about', '/contact']) {
      await page.goto(next)
      await expect(shipSwitch(page)).not.toBeChecked()
      await page.waitForTimeout(500)
      await page.mouse.move(300, 300)
      expect(await lookNow(page)).toBe('system')
    }
    expect(await page.locator('.ship-cursor').count()).toBe(0)
    await expectNotFetched(loaded)
    // On again: it comes back without a reload.
    await shipSwitch(page).check()
    await waitForCursor(page)
    await page.mouse.move(310, 300)
    expect(await lookNow(page)).toBe('rocket')
  })

  for (const before of ['on', 'off'] as const)
    test(`a click before the page's code has arrived counts (it was ${before})`, async ({
      page,
    }) => {
      await rememberPlain(page)
      if (before === 'off') await page.addInitScript(() => (localStorage['sp:cursor'] ??= 'off'))
      let release = () => {}
      const released = new Promise<void>((resolve) => (release = resolve))
      await page.route('**/_next/static/chunks/*.js', async (route) => {
        await released
        await route.continue()
      })
      await page.goto('/about', { waitUntil: 'commit' })
      // The page is written with the switch on, whatever was chosen before.
      await expect(shipSwitch(page)).toBeChecked()
      await shipSwitch(page).click()
      release()
      await expect.poll(() => page.evaluate(() => document.readyState)).toBe('complete')
      await page.waitForTimeout(800)
      await expect(shipSwitch(page)).not.toBeChecked()
      await expect.poll(() => page.evaluate(() => localStorage.getItem('sp:cursor'))).toBe('off')
      await expect(page.locator('.ship-cursor')).toHaveCount(0)
    })

  test('with storage blocked the switch works for the visit (quickstart 11)', async ({ page }) => {
    await page.addInitScript(() =>
      Object.defineProperty(window, 'localStorage', {
        get: () => {
          throw new DOMException('blocked', 'SecurityError')
        },
      }),
    )
    await page.goto('/contact')
    await shipSwitch(page).uncheck()
    await page.locator('.site-footer').getByRole('link', { name: 'Map' }).click()
    await expect(page).toHaveURL(/\/system$/)
    await expect(shipSwitch(page)).not.toBeChecked()
    await page.mouse.move(300, 300)
    expect(await lookNow(page)).toBe('system')
  })

  for (const [name, asked] of [
    ['forced colours', { forcedColors: 'active' }],
    ['more contrast', { contrast: 'more' }],
  ] as const)
    test(`${name}: the system pointer stays (quickstart 12, FR-012)`, async ({ page }) => {
      await openPlain(page)
      await page.mouse.move(300, 300)
      expect(await lookNow(page)).toBe('rocket')
      await page.emulateMedia(asked)
      await expectLook(page, 'system')
      await expect(page.locator('.ship-cursor')).toHaveCount(0)
    })

  test('reduced motion: a still rocket that docks (quickstart 12, FR-020, SC-008)', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openPlain(page)
    await page.mouse.move(100, 500)
    await page.mouse.move(700, 480, { steps: 25 })
    expect(await angle(page)).toBeCloseTo(REST, 0)
    expect(await trail(page)).toBe(0)
    for (const selector of ['main p', '.site-footer a']) {
      const at = await middle(page, selector)
      await page.mouse.move(at.x, at.y)
      expect(await docked(page)).toBe(selector === '.site-footer a')
      await page.waitForTimeout(400)
      const clip = { x: at.x - 40, y: at.y - 40, width: 80, height: 80 }
      expect(await lookNow(page)).toBe('rocket')
      const before = await page.screenshot({ clip })
      await page.waitForTimeout(1000)
      expect(before.equals(await page.screenshot({ clip }))).toBe(true)
    }
    await page.mouse.down()
    expect(await stamps(page)).toBe(0)
    await page.mouse.up()
  })

  test('above the open terminal, which works as before (FR-016)', async ({ page }) => {
    await openPlain(page)
    await open(page)
    const screen = (await page.locator('.terminal-screen').first().boundingBox())!
    const at = { x: screen.x + screen.width - 90, y: screen.y + 60 }
    await page.mouse.move(at.x, at.y)
    await expectLook(page, 'rocket')
    await expectOnTop(page, at)
    const controls = await undocked(page, terminal(page))
    expect(controls.missed).toEqual([])
    expect(controls.seen).toBeGreaterThan(0)
    await expect(commandLine(page)).toBeFocused()
    await run(page, 'help')
    const line = (await commandLine(page).boundingBox())!
    await page.mouse.move(line.x + 40, line.y + line.height / 2)
    expect(await lookNow(page)).toBe('system')
    await page.keyboard.press('Escape')
    await expect(terminal(page)).toHaveCount(0)
    await page.mouse.move(300, 300)
    expect(await lookNow(page)).toBe('rocket')
  })

  test('the footer passes axe, and the rocket is no stop for the keyboard (quickstart 14, FR-021)', async ({
    page,
  }) => {
    await openPlain(page)
    const result = await new AxeBuilder({ page }).include('.site-footer').analyze()
    expect(result.violations.map((violation) => violation.id)).toEqual([])
    await page.locator('.motion-switch input').first().focus()
    await page.keyboard.press('Tab')
    await expect(shipSwitch(page)).toBeFocused()
    expect(
      await shipSwitch(page).evaluate((element) => getComputedStyle(element).outlineStyle),
    ).not.toBe('none')
    await page.keyboard.press('Space')
    await expect(shipSwitch(page)).not.toBeChecked()
    // The layer has no name, no text and nothing to focus.
    await page.keyboard.press('Space')
    await waitForCursor(page)
    expect(await page.locator('.ship-cursor').textContent()).toBe('')
    expect(await page.locator('.ship-cursor :is(a, button, [tabindex])').count()).toBe(0)
  })
})

test('a phone gets no switch and never asks for the files (quickstart 13, FR-008, SC-006)', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'phone only')
  const loaded = chunkBodies(page)
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await page.touchscreen.tap(200, 500)
  await page.waitForTimeout(500)
  await expect(shipSwitch(page)).toHaveCount(0)
  expect(await page.locator('.ship-cursor').count()).toBe(0)
  await expectNotFetched(loaded)
})
