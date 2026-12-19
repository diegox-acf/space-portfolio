import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { sitePages } from '../../src/lib/site-map.ts'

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
