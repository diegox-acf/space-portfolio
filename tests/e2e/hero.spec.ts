import AxeBuilder from '@axe-core/playwright'
import { inflateSync } from 'node:zlib'
import type { Page } from '@playwright/test'
import { profile, taglineFull, taglineLine, taglineSpoken } from '../../content/index.ts'
import { layout, motion } from '../../tokens/generated/tokens.ts'
import { expect, settled, TEST_DATE, test, waitForUniverse } from './support/universe.ts'

// US2: the Observatory hero and its name loop (FR-008 to FR-019, SC-003; contracts/hero-dom.md).
const SWITCH = { name: 'Always reduce motion' } as const
type Phase = 'whole' | 'pull' | 'gone' | 'return'

const phase = (page: Page) => page.locator('.hero').getAttribute('data-phase') as Promise<Phase>
const hiddenLetters = (page: Page) =>
  page
    .locator('.wordmark [data-glyph]')
    .evaluateAll((glyphs) => glyphs.map((glyph) => getComputedStyle(glyph).visibility === 'hidden'))

/** Loads the hero with the clock running, then pauses it so the test steps time itself. */
async function openHero(page: Page) {
  await page.clock.install({ time: TEST_DATE })
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  // The scene fades in (a CSS transition, in real time): wait until it is fully shown.
  await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
  await pauseSoon(page)
}

/** Pauses the fake clock just ahead of now. Under load "now" can pass before the call lands, so
 *  it reads the time again and retries. */
async function pauseSoon(page: Page) {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 100 * attempt)
      return
    } catch (error) {
      if (attempt >= 5 || !String(error).includes('fast-forward to the past')) throw error
    }
  }
}

/** Steps until the loop turns from `whole` to `pull`: the loop is then 5.0–5.1 s in. */
async function syncToPull(page: Page) {
  for (const target of ['whole', 'pull'] as const) {
    for (let i = 0; (await phase(page)) !== target; i++) {
      expect(i, `waiting for ${target}`).toBeLessThan(140)
      await page.clock.runFor(100)
    }
  }
}

/** The colour on screen at (x, y), read from a 1 × 1 screenshot. */
async function pixel(page: Page, x: number, y: number): Promise<[number, number, number]> {
  const png = await page.screenshot({ clip: { x, y, width: 1, height: 1 } })
  const chunks: Buffer[] = []
  for (let at = 8; at < png.length;) {
    const length = png.readUInt32BE(at)
    if (png.toString('ascii', at + 4, at + 8) === 'IDAT')
      chunks.push(png.subarray(at + 8, at + 8 + length))
    at += length + 12
  }
  // One pixel in one row: the filter byte, then the colour, whatever the filter.
  const [, r = 0, g = 0, b = 0] = inflateSync(Buffer.concat(chunks))
  return [r, g, b]
}

/**
 * Whether the black hole's void sits at this fraction of the first screen. The disk's front edge
 * crosses the hole's lower half, so callers give a point in the visible void, above the centre.
 */
async function voidAt(page: Page, fx: number, fy: number) {
  const { width, height } = page.viewportSize()!
  const [r, g, b] = await pixel(page, Math.round(fx * width), Math.round(fy * height))
  return r + g + b < 60
}

/** Counts WebGL draw calls, to tell whether frames are drawn. */
function countDraws(page: Page) {
  return page.addInitScript(() => {
    const w = window as unknown as { __draws: number }
    w.__draws = 0
    for (const name of ['drawElements', 'drawArrays'] as const) {
      const proto = WebGL2RenderingContext.prototype as unknown as Record<
        string,
        (...args: unknown[]) => unknown
      >
      const original = proto[name]!
      proto[name] = function (this: unknown, ...args: unknown[]) {
        w.__draws++
        return original.apply(this, args)
      }
    }
  })
}
const draws = (page: Page) =>
  page.evaluate(() => (window as unknown as { __draws: number }).__draws)

test.describe('the name loop', () => {
  test('data-phase follows the timetable', async ({ page }) => {
    // Steps the clock through more than a whole loop, frame by frame.
    test.slow()
    await openHero(page)
    await syncToPull(page)
    const at: [number, Phase][] = [
      [1700, 'pull'], // 6.7–6.8 s
      [2300, 'gone'], // 9.0–9.1 s
      [1700, 'return'], // 10.7–10.8 s
      [2000, 'whole'], // 0.7–0.8 s of the next loop
      [4500, 'pull'], // 5.2–5.3 s
    ]
    for (const [step, expected] of at) {
      await page.clock.runFor(step)
      expect(await phase(page)).toBe(expected)
    }
  })

  test('the name is whole at least 4 s of every 12, over three loops (SC-003)', async ({
    page,
  }) => {
    test.slow()
    await openHero(page)
    await syncToPull(page)
    await page.evaluate(() => {
      const hero = document.querySelector<HTMLElement>('.hero')!
      const log: [string, number][] = [[hero.dataset.phase!, performance.now()]]
      ;(window as unknown as { __phases: typeof log }).__phases = log
      new MutationObserver(() => log.push([hero.dataset.phase!, performance.now()])).observe(hero, {
        attributeFilter: ['data-phase'],
      })
    })
    await page.clock.runFor(36_000)
    const log = await page.evaluate(
      () => (window as unknown as { __phases: [string, number][] }).__phases,
    )
    const wholes = log.flatMap(([name, start], i) =>
      name === 'whole' && log[i + 1] ? [log[i + 1]![1] - start] : [],
    )
    expect(wholes.length).toBeGreaterThanOrEqual(2)
    for (const length of wholes) expect(length).toBeGreaterThanOrEqual(4000)
  })

  test('an HTML letter hides only while its drawn copy moves', async ({ page }) => {
    await openHero(page)
    await syncToPull(page)
    await page.clock.runFor(400) // 5.4–5.5 s: the ✦ and the O are falling
    expect(await hiddenLetters(page)).toEqual([false, false, false, false, true, true])
    await page.clock.runFor(3600) // 9.0–9.1 s: all gone
    expect(await hiddenLetters(page)).toEqual(Array(6).fill(true))
    await page.clock.runFor(2000) // 11.0–11.1 s: all landed
    expect(await hiddenLetters(page)).toEqual(Array(6).fill(false))
  })

  test('reduced motion: the name stays whole', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openHero(page)
    for (let i = 0; i < 4; i++) {
      await page.clock.runFor(3000)
      expect(await phase(page)).toBe('whole')
      expect(await hiddenLetters(page)).toEqual(Array(6).fill(false))
    }
  })

  test('reduced motion: a resize still redraws the scene', async ({ page, isMobile }) => {
    test.skip(isMobile, 'starts at laptop size')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openHero(page)
    expect(await voidAt(page, 0.73, 0.24)).toBe(true)
    await page.setViewportSize({ width: 412, height: 860 })
    await expect
      .poll(async () => {
        await page.clock.runFor(100)
        return voidAt(page, 0.5, 0.17)
      })
      .toBe(true)
  })

  test('reduced motion turned on mid-pull makes the name whole; off restarts from whole', async ({
    page,
  }) => {
    test.slow()
    await openHero(page)
    await syncToPull(page)
    await page.clock.runFor(1000)
    expect((await hiddenLetters(page)).some(Boolean)).toBe(true)
    // Clicked in place: scrolling to the footer would take the hero off screen and pause it.
    await page.getByRole('switch', SWITCH).dispatchEvent('click')
    await page.clock.runFor(100)
    expect(await phase(page)).toBe('whole')
    expect(await hiddenLetters(page)).toEqual(Array(6).fill(false))
    await page.getByRole('switch', SWITCH).dispatchEvent('click')
    await page.clock.runFor(4600)
    expect(await phase(page)).toBe('whole')
    await page.clock.runFor(800)
    expect(await phase(page)).toBe('pull')
  })
})

test.describe('the hero page', () => {
  test('passes axe and keeps the keyboard order', async ({ page }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await settled(page)
    const results = await new AxeBuilder({ page }).include('.hero').analyze()
    expect(results.violations).toEqual([])
    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
    const actions = page.locator('.hero-actions')
    for (const control of [
      actions.getByRole('button', { name: 'Launch' }),
      actions.getByRole('button', { name: 'Terminal' }),
      actions.getByRole('button', { name: 'plain view' }),
      // The way in to the sky comes after them (feature 009).
      page.getByRole('link', { name: /^Tonight’s sky over / }),
      // The last one: mute (feature 010).
      page.getByRole('button', { name: 'Mute' }),
    ]) {
      await page.keyboard.press('Tab')
      await expect(control).toBeFocused()
    }
    await page.keyboard.press('Tab')
    await expect(page.locator('main .home-section :focus')).toHaveCount(1)
  })

  test('no frames are drawn while the hero is scrolled away', async ({ page }) => {
    await countDraws(page)
    await openHero(page)
    await page.clock.runFor(500)
    expect(await draws(page)).toBeGreaterThan(0)
    await page.locator('#dev-null').scrollIntoViewIfNeeded()
    await expect
      .poll(async () => {
        const before = await draws(page)
        await page.clock.runFor(300)
        return (await draws(page)) - before
      })
      .toBe(0)
  })

  // Feature 003 replaced Launch's scroll to Projects (D-057) with the warp: launch.spec.ts.
  test('Launch starts the warp; Terminal opens over the hero; the hero still opens next time', async ({
    page,
  }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await page.getByRole('button', { name: 'Launch' }).click()
    await expect(page.locator('.universe-layer')).toHaveAttribute('data-journey', /warping|flying/)
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await page.getByRole('button', { name: 'Terminal' }).click()
    await expect(page.getByRole('dialog', { name: 'Terminal' })).toBeVisible()
    await expect(page).toHaveURL(/\/$/)
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-view', 'universe')
    await waitForUniverse(page, 'ready')
  })

  test('the layout fits the screen: black hole and actions', async ({ page, isMobile }) => {
    await openHero(page)
    if (isMobile) {
      expect(await voidAt(page, 0.5, 0.17)).toBe(true)
      const name = await page.locator('#hero-name').boundingBox()
      expect(name!.y).toBeGreaterThan(0.2 * page.viewportSize()!.height)
      const launch = await page.getByRole('button', { name: 'Launch' }).boundingBox()
      expect(launch!.width).toBeGreaterThan(0.8 * page.viewportSize()!.width)
    } else {
      expect(await voidAt(page, 0.73, 0.24)).toBe(true)
    }
  })

  test('resizing from laptop to phone mid-loop switches the layout and keeps the loop going', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'starts at laptop size')
    await openHero(page)
    await syncToPull(page)
    const ink = page.locator('canvas.universe-ink')
    const laid = () => ink.evaluate((canvas: HTMLCanvasElement) => canvas.width)
    const before = await laid()
    await page.setViewportSize({ width: 412, height: 860 })
    // The scene lays itself out in real time, which the fake clock doesn't wait for.
    await expect.poll(laid).toBeLessThan(before)
    await page.clock.runFor(500)
    expect(await voidAt(page, 0.5, 0.17)).toBe(true)
    await page.clock.runFor(3500) // 9.0–9.1 s
    expect(await phase(page)).toBe('gone')
  })
})

// FR-032, D-065, D-066, D-070: contracts/hero-dom.md › Tagline, › About line.
test.describe('the tagline', () => {
  const { phrases } = profile.tagline
  const T = motion.taglineType
  /** The longest a turn can take: erase, pause, then type with the most jitter. */
  const longest = Math.max(...phrases.map((p) => [...p].length))
  const TURN = T.hold + longest * T.erase + T.pause + longest * (T.type + T.jitter) + 200
  const typed = (page: Page) => page.locator('.tagline-type')
  const text = (page: Page) => page.locator('.tagline-type-text').textContent()

  test('the first phrase, then erased and the next one typed after 3 s whole', async ({ page }) => {
    await openHero(page)
    expect(await text(page)).toBe(phrases[0])
    await expect(page.locator('.tagline-still')).toBeHidden()
    await expect(typed(page)).toContainText(profile.tagline.lead)
    // The hold started while the scene faded in, so step until the erasing begins.
    const STEP = 50
    let shown = phrases[0]!
    for (let waited = 0; shown === phrases[0] && waited < T.hold + STEP; waited += STEP) {
      await page.clock.runFor(STEP)
      shown = (await text(page)) ?? ''
    }
    // Erasing: a shorter start of the old phrase.
    expect([...shown].length).toBeLessThan([...phrases[0]!].length)
    expect(phrases[0]!.startsWith(shown)).toBe(true)
    // Then the next phrase, typed in, letter by letter.
    const seen = new Set<string>()
    for (let waited = 0; shown !== phrases[1] && waited < TURN; waited += STEP) {
      await page.clock.runFor(STEP)
      shown = (await text(page)) ?? ''
      if (shown && phrases[1]!.startsWith(shown)) seen.add(shown)
    }
    expect(shown).toBe(phrases[1])
    expect(seen.size).toBeGreaterThan(1)
  })

  test('the cursor follows the text and blinks', async ({ page }) => {
    await openHero(page)
    const cursor = page.locator('.tagline-type-cursor')
    // Shown (it may be in its dark half of a blink right now).
    await expect(cursor).not.toHaveCSS('display', 'none')
    // Over a whole turn, the cursor is lit and dark (it blinks while the phrase is whole).
    const seen = new Set<string | null>()
    for (let waited = 0; waited < TURN; waited += T.blink / 4) {
      seen.add(await cursor.getAttribute('data-on'))
      await page.clock.runFor(T.blink / 4)
    }
    expect(seen).toEqual(new Set(['true', 'false']))
  })

  test('screen readers get the spoken line once; the typed line is hidden from them', async ({
    page,
  }) => {
    await openHero(page)
    await expect(typed(page)).toHaveAttribute('aria-hidden', 'true')
    await expect(page.locator('.tagline-spoken')).toHaveText(taglineSpoken())
    await expect(page.locator('.hero .tagline')).toMatchAriaSnapshot(
      `- paragraph: ${JSON.stringify(taglineSpoken())}`,
    )
  })

  test('reduced motion: the first phrase, still, with no cursor', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openHero(page)
    await expect(page.locator('.tagline-type-cursor')).toBeHidden()
    for (let i = 0; i < 3; i++) {
      await page.clock.runFor(TURN)
      expect(await text(page)).toBe(phrases[0])
    }
  })

  // D-067: the typed line sits on its own line under the lead, which has no "·".
  test('the typed line has its own line under "Software developer"', async ({ page }) => {
    await openHero(page)
    const lead = typed(page).locator('.tagline-type-lead')
    const line = typed(page).locator('.tagline-type-line')
    await expect(lead).toHaveText(profile.tagline.lead)
    const l = await lead.boundingBox()
    const r = await line.boundingBox()
    const hero = await page.locator('.hero').boundingBox()
    expect(l).not.toBeNull()
    expect(r).not.toBeNull()
    expect(hero).not.toBeNull()
    if (!l || !r || !hero) return
    // The line starts right under the lead's line: below it, with less than a line's gap.
    expect(r.y).toBeGreaterThanOrEqual(l.y + l.height - 1)
    expect(r.y - (l.y + l.height)).toBeLessThan(l.height)
    if ((page.viewportSize()?.width ?? 0) < layout.breakpoint.laptop) {
      // Below the laptop breakpoint: both centred in the hero.
      const middle = hero.x + hero.width / 2
      expect(Math.abs(l.x + l.width / 2 - middle)).toBeLessThan(3)
      expect(Math.abs(r.x + r.width / 2 - middle)).toBeLessThan(3)
    } else {
      // The line starts at the lead's left edge.
      expect(Math.abs(r.x - l.x)).toBeLessThan(2)
    }
  })

  test('the longest phrase stays one line inside a 320 px phone', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 680 })
    await openHero(page)
    const line = page.locator('.tagline-type-line')
    // Wait for the longest phrase to be typed out.
    const index = phrases.findIndex((p) => [...p].length === longest)
    for (let i = 0; i < index; i++) await page.clock.runFor(TURN)
    expect(await text(page)).toBe(phrases[index])
    const box = (await line.boundingBox())!
    const lineHeight = await line.evaluate((el) => parseFloat(getComputedStyle(el).fontSize) * 1.6)
    expect(box.height).toBeLessThan(lineHeight)
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(320)
  })

  test('nothing moves when the typed line replaces the still line', async ({ page }) => {
    await page.goto('/')
    await waitForUniverse(page, 'loading')
    const before = (await page.locator('.hero .tagline').boundingBox())!
    await waitForUniverse(page, 'ready')
    const after = (await page.locator('.hero .tagline').boundingBox())!
    expect(after.y).toBeCloseTo(before.y, 0)
    expect(after.height).toBeCloseTo(before.height, 0)
    const shift = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let total = 0
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries() as (PerformanceEntry & {
              value: number
              hadRecentInput: boolean
            })[])
              if (!entry.hadRecentInput) total += entry.value
          }).observe({ type: 'layout-shift', buffered: true })
          setTimeout(() => resolve(total), 500)
        }),
    )
    expect(shift).toBeLessThan(0.05)
  })

  test('plain view: the still line in the hero, every phrase in About (D-066)', async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
    await page.goto('/')
    await expect(page.locator('.hero .tagline-still')).toHaveText(taglineLine())
    await expect(typed(page)).toBeHidden()
    await expect(page.locator('#about .about-tagline')).toHaveText(taglineFull())
  })

  test('JavaScript off: the still line in the hero, every phrase in About', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    for (const path of ['/', '/about']) {
      await page.goto(path)
      await expect(page.locator('.about-tagline')).toHaveText(taglineFull())
    }
    await page.goto('/')
    await expect(page.locator('.hero .tagline-still')).toHaveText(taglineLine())
    await context.close()
  })
})
