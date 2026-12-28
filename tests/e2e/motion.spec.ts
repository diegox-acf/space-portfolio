import { expect, test } from '@playwright/test'
import { rememberPlain } from './support/plain.ts'

// The plain pages themselves (feature 004: a place's address arrives in the universe).
test.beforeEach(({ page }) => rememberPlain(page))

// FR-016, FR-017, research R6
const SWITCH = { name: 'Always reduce motion' } as const

test.describe('reduced motion', () => {
  test('with the device set to reduce, hover changes colour but nothing moves', async ({
    page,
  }, info) => {
    test.skip(info.project.name === 'phone', 'hover is a pointer check')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/projects/project-1')
    const face = page.locator('.btn-primary .btn-face')
    const before = await face.evaluate((el) => getComputedStyle(el).backgroundColor)
    await page.locator('.btn-primary').hover()
    await expect
      .poll(() => face.evaluate((el) => getComputedStyle(el).backgroundColor))
      .not.toBe(before)
    await expect(face).toHaveCSS('transform', 'none')
  })

  test('without reduce, hover lifts the button', async ({ page }, info) => {
    test.skip(info.project.name === 'phone', 'hover is a pointer check')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/projects/project-1')
    await page.locator('.btn-primary').hover()
    const face = page.locator('.btn-primary .btn-face')
    await expect.poll(() => face.evaluate((el) => getComputedStyle(el).transform)).not.toBe('none')
  })

  test('"Always reduce" without the device setting also stops ::before and ::after moving', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/projects/project-1')
    await page.getByRole('switch', SWITCH).check()
    const pseudo = (selector: string, which: '::before' | '::after') =>
      page
        .locator(selector)
        .first()
        .evaluate((el, w) => getComputedStyle(el, w).transitionProperty, which)
    expect(await pseudo('.switch-input', '::before')).not.toContain('transform')
    expect(await pseudo('.btn-face', '::before')).not.toContain('transform')
    expect(await pseudo('.btn-face', '::after')).not.toContain('opacity')
  })

  test('"Always reduce" applies at once and survives a reload and other pages', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await page.getByRole('switch', SWITCH).check()
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce')
    await expect(page.getByRole('switch', SWITCH)).toBeChecked()
    await page.goto('/about')
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce')
  })

  test("a click before the page's code has arrived counts and is remembered", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    let release = () => {}
    const released = new Promise<void>((resolve) => (release = resolve))
    await page.route('**/_next/static/chunks/*.js', async (route) => {
      await released
      await route.continue()
    })
    await page.goto('/about', { waitUntil: 'commit' })
    await page.getByRole('switch', SWITCH).click()
    await expect(page.locator('html')).not.toHaveAttribute('data-motion', /.*/)
    release()
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce')
    await expect(page.getByRole('switch', SWITCH)).toBeChecked()
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce')
    await expect(page.getByRole('switch', SWITCH)).toBeChecked()
  })

  test('"Follow my system" leaves it to the device', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('switch', SWITCH).check()
    await page.getByRole('switch', SWITCH).uncheck()
    await expect(page.locator('html')).not.toHaveAttribute('data-motion', /.*/)
    await page.reload()
    await expect(page.locator('html')).not.toHaveAttribute('data-motion', /.*/)
  })

  test('without scripting the switch is hidden', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto('/')
    await expect(page.getByRole('switch', SWITCH)).toBeHidden()
    await context.close()
  })

  test('with storage blocked, nothing errors and the switch still works on this page', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(String(e)))
    await page.addInitScript(() => {
      const blocked = () => {
        throw new DOMException('blocked', 'SecurityError')
      }
      Object.defineProperty(window, 'localStorage', { get: blocked, configurable: true })
    })
    await page.goto('/')
    await page.getByRole('switch', SWITCH).check()
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce')
    expect(errors).toEqual([])
  })
})
