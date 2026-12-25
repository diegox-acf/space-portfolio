import { expect, test, type Page } from '@playwright/test'
import { pageTitle } from '../../src/lib/metadata.ts'
import { sitePages } from '../../src/lib/site-map.ts'
import { rememberPlain } from './support/plain.ts'

// Every page in contracts/routes.md, at laptop and phone size (US1, FR-001, FR-002, FR-013).
const titleFor = (path: string, title: string) => (path === '/' ? pageTitle() : pageTitle(title))

async function consoleErrors(page: Page, run: () => Promise<unknown>): Promise<string[]> {
  const errors: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  await run()
  return errors
}

for (const { path, title } of sitePages) {
  test.describe(`page ${path}`, () => {
    test.beforeEach(({ page }) => (path === '/' ? undefined : rememberPlain(page)))

    test('has one h1, its title, and no console errors', async ({ page }) => {
      const errors = await consoleErrors(page, async () => {
        const response = await page.goto(path)
        expect(response?.status()).toBe(200)
        await page.waitForLoadState('networkidle')
      })
      await expect(page.locator('h1')).toHaveCount(1)
      await expect(page).toHaveTitle(titleFor(path, title))
      expect(errors).toEqual([])
    })

    test('shows its content and links with scripting off (FR-002)', async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false })
      const page = await context.newPage()
      await page.goto(path)
      await expect(page.locator('h1')).toBeVisible()
      expect((await page.locator('main').innerText()).trim().length).toBeGreaterThan(0)
      await expect(page.locator('header a[href="/"]')).toHaveCount(1)
      await expect(page.locator('header a[href="/system"]')).toHaveCount(1)
      await context.close()
    })

    test('fits 320 px without sideways scrolling (FR-013)', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      await page.goto(path)
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })

    test('controls are at least 44 px on a phone (FR-013)', async ({ page }, info) => {
      test.skip(info.project.name !== 'phone', 'touch targets are checked on the phone project')
      await page.goto(path)
      const small = await page.evaluate(() =>
        [
          ...document.querySelectorAll<HTMLElement>(
            'header a, footer a, a.btn, button, input, [role="switch"]',
          ),
        ]
          .filter((el) => el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden')
          // A checkbox or switch is touched through its label row (components.md › Form controls).
          .map((el) => (el instanceof HTMLInputElement && el.closest('label')) || el)
          .map((el) => ({
            el: el.textContent?.trim() || el.outerHTML.slice(0, 60),
            ...el.getBoundingClientRect().toJSON(),
          }))
          .filter((r) => r.height < 44 || r.width < 44)
          .map((r) => `${r.el} (${Math.round(r.width)} × ${Math.round(r.height)})`),
      )
      expect(small).toEqual([])
    })
  })
}

test.describe('addresses', () => {
  test('an unknown address is "404 · lost in space" with status 404, linking home and to the map', async ({
    page,
  }) => {
    const response = await page.goto('/nope/not-here')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('404 · lost in space')
    await expect(page.locator('main a[href="/"]')).toHaveCount(1)
    await expect(page.locator('main a[href="/system"]')).toHaveCount(1)
  })

  for (const [from, section] of [
    ['/projects', 'projects'],
    ['/experiments', 'experiments'],
    ['/extras', 'extras'],
  ] as const) {
    test(`${from} forwards to /#${section} with scripting off (FR-031)`, async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false })
      const page = await context.newPage()
      await page.goto(from)
      await page.waitForURL(`**/#${section}`)
      await expect(page.locator(`#${section}`)).toBeAttached()
      await context.close()
    })
  }

  test('/dev/null opens the /dev/null page', async ({ page }) => {
    await page.goto('/dev/null')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('/dev/null')
  })

  test('/about/ opens the About page', async ({ page }) => {
    await page.goto('/about/')
    await expect(page).toHaveURL(/\/about$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('About')
  })
})
