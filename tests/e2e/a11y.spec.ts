import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { destinations } from '../../src/lib/destinations.ts'
import { sitePages } from '../../src/lib/site-map.ts'
import { contrastRatio } from '../../scripts/tokens.ts'
import {
  expectAirborne,
  flyPaused,
  foldAutopilot,
  labelCentre,
  landAt,
  pauseClock,
} from './support/flight.ts'
import { rememberPlain } from './support/plain.ts'
import { settled, test as universeTest, waitForUniverse } from './support/universe.ts'

// FR-014, SC-006. Every route at both sizes.
const routes = [...sitePages.map((p) => p.path), '/nope']

async function focusRing(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement
    const style = getComputedStyle(el)
    return {
      outline: style.outlineStyle,
      width: parseFloat(style.outlineWidth),
      band: style.boxShadow,
    }
  })
}

for (const path of routes) {
  test.describe(`a11y ${path}`, () => {
    test.beforeEach(({ page }) => (path === '/' ? undefined : rememberPlain(page)))

    test('axe finds no WCAG 2.2 AA violations', async ({ page }) => {
      await page.goto(path)
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .exclude('.grain')
        .analyze()
      expect(
        result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`),
      ).toEqual([])
    })

    test('one h1 and no skipped heading levels', async ({ page }) => {
      await page.goto(path)
      const levels = await page
        .locator('h1, h2, h3, h4, h5, h6')
        .evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])))
      expect(levels.filter((l) => l === 1)).toHaveLength(1)
      expect(levels[0]).toBe(1)
      for (let i = 1; i < levels.length; i++)
        expect(levels[i]! - levels[i - 1]!).toBeLessThanOrEqual(1)
    })

    test('reflows at 320 px, also with WCAG text spacing (1.4.10, 1.4.12)', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      await page.goto(path)
      const fits = () =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        )
      expect(await fits()).toBe(true)
      // The page policy blocks injected <style> tags, so the spacing goes in through the CSSOM.
      await page.evaluate(() => {
        const sheet = new CSSStyleSheet()
        sheet.replaceSync(
          '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }',
        )
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
      })
      expect(await fits()).toBe(true)
      // The fonts are the system's (tokens/typography): Linux falls back to DejaVu Sans, which is
      // wider than Segoe UI or San Francisco. Verdana has about its width, so the check also holds
      // with Linux metrics on Windows and macOS.
      await page.evaluate(() => {
        const sheet = new CSSStyleSheet()
        sheet.replaceSync(
          ':root { --font-body: Verdana, "DejaVu Sans", sans-serif; --font-display: Verdana, "DejaVu Sans", sans-serif; }',
        )
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
      })
      expect(await fits()).toBe(true)
    })
  })
}

test('the skip link comes first and moves focus to the content', async ({ page }) => {
  await page.goto('/about')
  await page.keyboard.press('Tab')
  await expect(page.locator(':focus')).toHaveText('Skip to content')
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()
})

test('Tab follows reading order: header, then main, then footer', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'keyboard order is checked on the laptop')
  await page.goto('/')
  // The head script guesses the universe until the device check refuses headless Chromium's
  // software renderer (feature 02, D-062); the plain header shows from then on.
  await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
  const order: string[] = []
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab')
    const zone = await page.evaluate(() => {
      const el = document.activeElement
      return el?.closest('header')
        ? 'header'
        : el?.closest('main')
          ? 'main'
          : el?.closest('footer')
            ? 'footer'
            : 'other'
    })
    if (order.at(-1) !== zone) order.push(zone)
    if (zone === 'footer') break
  }
  expect(order.filter((z) => z !== 'other')).toEqual(['header', 'main', 'footer'])
})

// The plain /dev/null page uses cream cards; the dark /dev/null card is drawn in the universe
// (feature 06), so here the ring is checked on navy, on cream cards and on the switch.
test('the focus ring shows on the navy page and on cream cards', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'checked once, on the laptop')
  for (const [path, selector] of [
    ['/', 'header a[href="/"]'],
    ['/', '#projects .tile a'],
    ['/projects/project-1', '.card .btn'],
    ['/', 'footer [role="switch"]'],
  ] as const) {
    await page.goto(path)
    const target = page.locator(selector).first()
    let found = false
    for (let i = 0; i < 80 && !found; i++) {
      await page.keyboard.press('Tab')
      found = await target.evaluate((el) => el === document.activeElement)
    }
    expect(found, `Tab reaches ${selector} on ${path}`).toBe(true)
    const ring = await focusRing(page)
    expect(ring.outline).toBe('dashed')
    expect(ring.width).toBeGreaterThanOrEqual(3)
    expect(ring.band).not.toBe('none')
  }
})

test('forced colours keep every link and control visible', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  const hidden = await page.locator('a, button, input').evaluateAll(
    (els) =>
      els.filter((el) => {
        const r = (el as HTMLElement).getBoundingClientRect()
        return (el as HTMLElement).offsetParent !== null && (r.width === 0 || r.height === 0)
      }).length,
  )
  expect(hidden).toBe(0)
  const tile = await page
    .locator('.tile')
    .first()
    .evaluate((el) => getComputedStyle(el).borderStyle)
  expect(tile).toBe('solid')
})

test.describe('long content (spec edge case, FR-013)', () => {
  test('a very long title and unbroken word wrap inside the card at 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('/projects/project-1')
    const long = 'Supercalifragilisticexpialidocious'.repeat(4)
    await page.evaluate((word) => {
      const title = document.querySelector('h1')
      if (title) title.textContent = `${word} and a very long project title that keeps going`
      const text = document.querySelector('main article p')
      if (text) text.textContent = `See ${word} for details.`
    }, long)
    const fits = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )
    expect(fits).toBe(true)
  })
})

// Feature 02 (FR-030): the hero, the loading screen and the failure notice in forced colours and
// at 200 % zoom. Zoom is a halved laptop viewport (1280 × 800 at 200 % is 640 × 400 CSS px).
universeTest.describe('the universe screens', () => {
  universeTest.use({ crashHook: true })

  /** Counts shown links and controls with no size: in forced colours they would be invisible. */
  const sizeless = (page: Page) =>
    page.locator('a, button').evaluateAll(
      (els) =>
        els.filter((el) => {
          const r = (el as HTMLElement).getBoundingClientRect()
          return (el as HTMLElement).offsetParent !== null && (r.width === 0 || r.height === 0)
        }).length,
    )
  const fits = (page: Page) =>
    page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )
  /** Slows the scene's files so the loading screen stays up. */
  const slowScene = (page: Page) =>
    page.route('**/_next/static/chunks/**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2500))
      await route.continue()
    })

  for (const zoom of [false, true]) {
    const label = zoom ? 'at 200 % zoom' : 'in forced colours'
    universeTest.describe(label, () => {
      universeTest.beforeEach(async ({ page, isMobile }) => {
        universeTest.skip(isMobile && zoom, 'zoom is checked on the laptop')
        if (zoom) await page.setViewportSize({ width: 640, height: 400 })
        else await page.emulateMedia({ forcedColors: 'active' })
      })

      universeTest('the loading screen', async ({ page }) => {
        await slowScene(page)
        await page.goto('/')
        await waitForUniverse(page, 'loading')
        await expect(page.getByRole('progressbar', { name: 'Loading the universe' })).toBeVisible()
        await expect(page.locator('.loading-plain')).toBeVisible()
        expect(await sizeless(page)).toBe(0)
        expect(await fits(page)).toBe(true)
      })

      universeTest('the hero', async ({ page }) => {
        await page.goto('/')
        await waitForUniverse(page, 'ready')
        await settled(page)
        for (const name of ['Launch', 'Terminal', 'plain view'])
          await expect(page.getByRole('button', { name })).toBeVisible()
        expect(await sizeless(page)).toBe(0)
        expect(await fits(page)).toBe(true)
        // In forced colours the visitor's theme sets the contrast, and axe reads Chromium's unforced
        // text fill (cream) instead of the forced colour it paints, so it checks contrast only at zoom.
        const axe = new AxeBuilder({ page }).include('.hero')
        const results = await (zoom ? axe : axe.disableRules(['color-contrast'])).analyze()
        expect(results.violations).toEqual([])
      })

      universeTest('the failure notice', async ({ page }) => {
        await page.goto('/')
        await waitForUniverse(page, 'ready')
        await page.evaluate(() => Object.assign(window, { __spCrash: true }))
        // Next.js adds its own empty alert (the route announcer), so the notice is found by class.
        const notice = page.locator('.failure-notice[role="alert"]')
        await expect(notice).toBeVisible()
        await expect(page.getByRole('button', { name: 'try again' })).toBeInViewport()
        expect(await notice.evaluate((el) => getComputedStyle(el).borderStyle)).toBe('solid')
        expect(await sizeless(page)).toBe(0)
        expect(await fits(page)).toBe(true)
      })
    })
  }
})

// Short screens (a laptop at 200 % zoom, a phone on its side): the buttons and the loading links
// come after the tagline, never over the name (1.4.4, 1.4.10; app/globals.css › short).
universeTest.describe('short screens', () => {
  universeTest.skip(({ isMobile }) => isMobile, 'sizes are set by hand')
  const bottomOf = (page: Page, selector: string) =>
    page.locator(selector).evaluate((el) => el.getBoundingClientRect().bottom)
  const topOf = (page: Page, selector: string) =>
    page.locator(selector).evaluate((el) => el.getBoundingClientRect().top)

  for (const [width, height] of [
    [640, 400],
    [844, 390],
  ] as const) {
    universeTest(
      `${width} × ${height}: the hero's buttons sit below the tagline`,
      async ({ page }) => {
        await page.setViewportSize({ width, height })
        await page.goto('/')
        await waitForUniverse(page, 'ready')
        await settled(page)
        expect(await topOf(page, '.hero-actions')).toBeGreaterThanOrEqual(
          await bottomOf(page, '.tagline'),
        )
      },
    )
  }

  universeTest('640 × 400: the loading links sit below the tagline', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 400 })
    await page.route('**/_next/static/chunks/**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2500))
      await route.continue()
    })
    await page.goto('/')
    await waitForUniverse(page, 'loading')
    expect(await topOf(page, '.loading-plain')).toBeGreaterThanOrEqual(
      await bottomOf(page, '.tagline'),
    )
  })
})

// Feature 003 (T052): the open autopilot, with a group open, at both sizes.
universeTest.describe('the autopilot', () => {
  universeTest('axe finds nothing on the open autopilot', async ({ page }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await page.getByRole('button', { name: /Launch/ }).click()
    await page.keyboard.press('Escape')
    await expect(page.locator('.flight-hud')).toHaveAttribute('data-autopilot', 'open', {
      timeout: 15_000,
    })
    await page.getByRole('menuitem', { name: /Projects/ }).click()
    await expect(page.getByRole('menuitem', { name: /Projects/ })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    const results = await new AxeBuilder({ page }).include('#autopilot').analyze()
    expect(results.violations).toEqual([])
  })
})

// Feature 003 (T061): at 200 % zoom (a 1280 px window is 640 CSS px wide) the HUD, the open
// autopilot and the land prompt stay inside the screen and usable.
universeTest.describe('the flight at 200 % zoom', () => {
  universeTest('everything stays inside the screen', async ({ page, isMobile }) => {
    universeTest.skip(isMobile, 'browser zoom on a laptop window')
    await page.setViewportSize({ width: 640, height: 400 })
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await page.getByRole('button', { name: /Launch/ }).click()
    await page.keyboard.press('Escape')
    const hud = page.locator('.flight-hud')
    await expect(hud).toHaveAttribute('data-autopilot', 'open', { timeout: 15_000 })
    const inside = async (selector: string) => {
      for (const box of await page
        .locator(selector)
        .evaluateAll((els) =>
          els
            .filter((el) => (el as HTMLElement).offsetParent !== null)
            .map((el) => el.getBoundingClientRect().toJSON() as DOMRect),
        )) {
        expect(box.left, selector).toBeGreaterThanOrEqual(0)
        expect(box.right, selector).toBeLessThanOrEqual(640)
        expect(box.top, selector).toBeGreaterThanOrEqual(0)
        expect(box.bottom, selector).toBeLessThanOrEqual(400)
      }
    }
    await inside('.flight-bar button')
    await inside('#autopilot')
    await page.getByRole('menuitem', { name: 'Contact' }).click()
    // Real time: under software WebGL the flight's capped steps run slower than the clock.
    await expect(hud).toHaveAttribute('data-journey', 'landed', { timeout: 60_000 })
    await settled(page)
    await inside('.land-card')
    await inside('.land-actions button')
    await page.getByRole('button', { name: 'Take off' }).click()
    await expect(hud).toHaveAttribute('data-in-range', '/contact', { timeout: 60_000 })
    await inside('.land-prompt')
    const results = await new AxeBuilder({ page }).include('.flight-hud').analyze()
    expect(results.violations).toEqual([])
  })
})

// Feature 003 (T041): the flight HUD at both sizes.
universeTest.describe('the flight HUD', () => {
  universeTest('axe finds nothing on the HUD while flying', async ({ page }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await page.getByRole('button', { name: /Launch/ }).click()
    await page.keyboard.press('Escape')
    await expect(page.locator('.flight-hud')).toHaveAttribute('data-journey', 'flying', {
      timeout: 15_000,
    })
    await settled(page)
    const results = await new AxeBuilder({ page }).include('.flight-hud').analyze()
    expect(results.violations).toEqual([])
    // Every control is at least 44 px (flight-dom.md › HUD bar).
    const small = await page.locator('.flight-hud button').evaluateAll(
      (buttons) =>
        buttons.filter((b) => {
          const r = b.getBoundingClientRect()
          // Hidden controls (a closed submenu) have no box.
          if (r.width === 0 && r.height === 0) return false
          return Math.round(r.width) < 44 || Math.round(r.height) < 44
        }).length,
    )
    expect(small).toBe(0)
  })
})

// Feature 004 (T084): pointing is for the eye; the autopilot tells the same to everyone else.
universeTest(
  'the reticle and the names are hidden from assistive technology, and the label reads well',
  async ({ page, isMobile, touch }) => {
    await flyPaused(page)
    await foldAutopilot(page)
    const at = await labelCentre(page, '/contact')
    if (isMobile) await touch.tap(at)
    else await page.mouse.move(at.x, at.y)
    await page.clock.runFor(400)
    await expect(page.locator('.place-label')).toBeVisible()
    for (const layer of ['.place-label', '.reticle', '.flight-label'])
      await expect(
        page.locator(layer).first().locator('xpath=ancestor::*[@aria-hidden="true"]'),
      ).not.toHaveCount(0)
    const colours = await page.locator('.place-label-card').evaluate((card) => {
      const { color, backgroundColor } = getComputedStyle(card)
      return [color, backgroundColor].map((c) => c.match(/\d+/g)!.slice(0, 3).map(Number))
    })
    const [ink, cream] = colours.map(
      (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join(''),
    )
    expect(contrastRatio(ink!, cream!)).toBeGreaterThanOrEqual(4.5)
  },
)

// Feature 004 (T058, SC-010): one card of each kind, at both sizes, and in forced colours.
const oneOfEach = [
  '/about',
  '/contact',
  '/experience',
  '/stack',
  '/now',
  ...(['Projects', 'Experiments', 'Extras'] as const).map(
    (group) => destinations.find((d) => d.group === group)!.id,
  ),
]
universeTest.describe('the landing cards', () => {
  for (const forced of [false, true])
    universeTest(
      `axe finds nothing on a card of each kind${forced ? ', in forced colours' : ''}`,
      async ({ page }) => {
        universeTest.setTimeout(180_000)
        if (forced) await page.emulateMedia({ forcedColors: 'active' })
        await flyPaused(page, { reduce: true })
        for (const id of oneOfEach) {
          await landAt(page, id)
          await settled(page)
          // axe waits on timers, which stand still while the clock is paused.
          await page.clock.resume()
          const results = await new AxeBuilder({ page }).include('.land-card').analyze()
          await pauseClock(page)
          expect(
            results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`),
            id,
          ).toEqual([])
          const levels = await page
            .locator('.land-card :is(h1, h2, h3, h4, h5, h6)')
            .evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])))
          expect(levels[0], id).toBe(2)
          for (let i = 1; i < levels.length; i++)
            expect(levels[i]! - levels[i - 1]!, id).toBeLessThanOrEqual(1)
          // 44 px targets on touch, 24 px with a mouse: every control has the larger.
          const small = await page
            .locator('.land-card :is(button, .land-plain)')
            .evaluateAll(
              (els) => els.filter((el) => el.getBoundingClientRect().height < 43.5).length,
            )
          expect(small, id).toBe(0)
          await page.keyboard.press('Escape')
          await expectAirborne(page, id)
        }
      },
    )
})

// Feature 005 (quickstart 21, SC-008): the open console over a plain page. At 200 % zoom a
// 1280 × 800 window is 640 × 400 CSS px, at 400 % it is 320 × 200.
universeTest.describe('the terminal', () => {
  const VIEWS = [
    { label: 'as it is' },
    { label: 'at 200 % zoom', size: { width: 640, height: 400 } },
    { label: 'at 400 % zoom', size: { width: 320, height: 200 } },
    { label: 'in forced colours', forced: true },
  ]
  for (const { label, size, forced } of VIEWS)
    universeTest(`axe finds nothing ${label}`, async ({ page, isMobile }) => {
      universeTest.skip(isMobile && Boolean(size), 'browser zoom on a laptop window')
      if (size) await page.setViewportSize(size)
      if (forced) await page.emulateMedia({ forcedColors: 'active' })
      await page.goto('/colophon')
      await page.keyboard.press('Control+Backquote')
      const line = page.getByRole('textbox', { name: 'Command' })
      for (const command of ['ls', 'cat project-1', 'help']) {
        await line.fill(command)
        await line.press('Enter')
      }
      await expect(page.locator('.terminal')).not.toHaveAttribute('data-booting')
      // The power-on squeezes the picture: only after it does the text have its size.
      await expect(page.locator('.terminal')).toHaveAttribute('data-entered')
      // Axe reads the unforced colours, as on the hero above.
      const axe = new AxeBuilder({ page }).include('.terminal')
      const results = await (forced ? axe.disableRules(['color-contrast']) : axe).analyze()
      expect(
        results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`),
      ).toEqual([])
      const off = page.getByRole('button', { name: /^OFF/ })
      for (const control of [line, off]) await expect(control).toBeInViewport({ ratio: 1 })
      const text = await page.getByRole('log').evaluate((el) => {
        const row = parseFloat(getComputedStyle(el).lineHeight)
        return el.clientHeight / row
      })
      expect(text, 'lines of text').toBeGreaterThanOrEqual(3)
    })

  universeTest(
    'names in the text are 24 px high, chips 44 px, and Tab reaches every control',
    async ({ page, isMobile }) => {
      await page.goto('/colophon')
      await page.keyboard.press('Control+Backquote')
      const line = page.getByRole('textbox', { name: 'Command' })
      for (const command of ['ls', 'ls dev']) {
        await line.fill(command)
        await line.press('Enter')
      }
      await expect(page.locator('.terminal')).toHaveAttribute('data-entered')
      const small = await page
        .locator('.terminal :is(button, a)')
        .evaluateAll((all) => all.filter((el) => el.getBoundingClientRect().height < 24).length)
      expect(small).toBe(0)
      const chips = page.locator('.terminal-chip')
      expect((await chips.count()) > 0).toBe(isMobile)
      const low = await page
        .locator('.terminal-chip, .terminal-off')
        .evaluateAll((all) => all.filter((el) => el.getBoundingClientRect().height < 44).length)
      if (isMobile) expect(low).toBe(0)
      await page.getByRole('log').focus()
      const stops: string[] = []
      for (let i = 0; i < 3 + (await chips.count()); i++) {
        await page.keyboard.press('Tab')
        stops.push(await page.evaluate(() => document.activeElement!.className))
      }
      const order = ['terminal-name', 'terminal-input', 'terminal-chip', 'terminal-off']
      expect([...new Set(stops)]).toEqual(
        order.filter((stop) => isMobile || stop !== 'terminal-chip'),
      )
      expect(stops.at(-1)).toBe('terminal-off')
      // Nothing behind the console can be reached.
      for (let i = 0; i < 4; i++) {
        await page.keyboard.press('Tab')
        const outside = await page.evaluate(() => {
          const now = document.activeElement!
          return now !== document.body && !now.closest('.terminal')
        })
        expect(outside).toBe(false)
      }
    },
  )
})
