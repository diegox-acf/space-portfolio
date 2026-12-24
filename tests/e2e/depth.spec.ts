import type { Page } from '@playwright/test'
import { expect, TEST_DATE, test, waitForUniverse } from './support/universe.ts'

// US5: data-model.md › Parallax, › Name loop `timeScale` (FR-012 to FR-016).

/** The wordmark's parallax offset in px, read from its `translate`. */
async function nameOffset(page: Page): Promise<{ x: number; y: number }> {
  const value = await page.locator('.wordmark').evaluate((el) => getComputedStyle(el).translate)
  if (!value || value === 'none') return { x: 0, y: 0 }
  const [x = '0', y = '0'] = value.split(' ')
  return { x: parseFloat(x), y: parseFloat(y) }
}

const phase = (page: Page) => page.locator('.hero').getAttribute('data-phase')
const look = async (page: Page) =>
  Number((await page.locator('.hero').getAttribute('data-look')) ?? 0)

/** A touch swipe through Chromium's input pipeline, so touch-action and scrolling are real. */
async function swipe(page: Page, from: [number, number], to: [number, number], steps = 12) {
  const session = await page.context().newCDPSession(page)
  const point = (x: number, y: number) => [{ x, y, id: 1 }]
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: point(...from),
  })
  for (let i = 1; i <= steps; i++) {
    const x = from[0] + ((to[0] - from[0]) * i) / steps
    const y = from[1] + ((to[1] - from[1]) * i) / steps
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(x, y) })
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await session.detach()
}

test.describe('laptop', () => {
  test.skip(({ isMobile }) => isMobile, 'pointer parallax is for a mouse')

  test('the name layer follows the pointer within 16.8 × 9.6 px, and rests when it leaves', async ({
    page,
  }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await page.mouse.move(0, 0)
    // Top left is input (−1, −1): the name moves right and down by 0.6 × 28 and 0.6 × 16.
    await expect.poll(async () => (await nameOffset(page)).x, { timeout: 4000 }).toBeGreaterThan(16)
    const { x, y } = await nameOffset(page)
    expect(x).toBeLessThanOrEqual(16.8 + 0.05)
    expect(y).toBeGreaterThan(9)
    expect(y).toBeLessThanOrEqual(9.6 + 0.05)

    await page.evaluate(() =>
      window.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: null })),
    )
    await expect
      .poll(async () => Math.abs((await nameOffset(page)).x), { timeout: 4000 })
      .toBeLessThan(0.5)
  })

  test('the pointer near the black hole speeds up the pull', async ({ page }) => {
    test.slow() // two loads, then up to 14 s of loop each, frame by frame
    const { width, height } = page.viewportSize()!
    /** Real seconds of loop, in 100 ms fake-clock steps, until the letters are gone. */
    await page.clock.install({ time: TEST_DATE })
    const stepsToGone = async (pointer: [number, number]) => {
      // The clock runs again for the load, then pauses for the stepping.
      await page.clock.resume()
      await page.goto('/')
      await waitForUniverse(page, 'ready')
      await page.mouse.move(...pointer)
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 200)
      let steps = 0
      while ((await phase(page)) !== 'gone') {
        expect(steps, 'waiting for gone').toBeLessThan(140)
        await page.clock.runFor(100)
        steps++
      }
      return steps
    }
    // Far from the black hole (bottom left), then on it (the laptop layout puts it at 73 %, 27 %).
    const away = await stepsToGone([width * 0.05, height * 0.95])
    const near = await stepsToGone([width * 0.73, height * 0.27])
    expect(near).toBeLessThan(away - 10)
  })
})

test.describe('phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'tilt and touch are for a phone')

  test('tilting moves the name layer', async ({ page }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    // Right and toward the visitor: input (1, 1), so the name moves left and up.
    for (let i = 0; i < 20; i++) {
      await page.evaluate(() =>
        window.dispatchEvent(
          new DeviceOrientationEvent('deviceorientation', { gamma: 30, beta: 70 }),
        ),
      )
      await page.waitForTimeout(60)
    }
    await expect.poll(async () => (await nameOffset(page)).x, { timeout: 4000 }).toBeLessThan(-15)
    expect((await nameOffset(page)).y).toBeLessThan(-8)
  })

  test('a sideways drag on the sky turns the view without scrolling', async ({ page }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    const { width, height } = page.viewportSize()!
    // High on the sky, clear of the name and the buttons.
    await swipe(page, [width * 0.2, height * 0.08], [width * 0.8, height * 0.09])
    await expect.poll(() => look(page)).not.toBe(0)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })

  test('a vertical swipe on the sky still scrolls the page', async ({ page }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    const { width, height } = page.viewportSize()!
    await swipe(page, [width * 0.5, height * 0.6], [width * 0.5, height * 0.1])
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50)
    expect(await look(page)).toBe(0)
  })
})

test('reduced motion: nothing shifts', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  if (isMobile) {
    await page.evaluate(() =>
      window.dispatchEvent(
        new DeviceOrientationEvent('deviceorientation', { gamma: 30, beta: 70 }),
      ),
    )
  } else {
    await page.mouse.move(0, 0)
  }
  await page.waitForTimeout(1200)
  expect(await nameOffset(page)).toEqual({ x: 0, y: 0 })
})
