import AxeBuilder from '@axe-core/playwright'
import { rememberPlain } from './support/plain.ts'
import { expectSky, NIGHT, openHill, sign } from './support/sky.ts'
import { expect, settled, test } from './support/universe.ts'

// Feature 009, US2: what is up tonight, in words (contracts/tonight.md; FR-027, SC-012).
test.describe.configure({ timeout: 90_000 })
test.use({ testDate: NIGHT, timezoneId: 'Europe/Madrid' })

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
type Page = import('@playwright/test').Page
async function violations(page: Page, ...off: string[]) {
  await settled(page)
  const { violations } = await new AxeBuilder({ page })
    .withTags(TAGS)
    .exclude('.grain')
    .disableRules(off)
    .analyze()
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)
}

test('the page works out tonight’s sky, and nothing below it moves', async ({ page }) => {
  await rememberPlain(page)
  let shift = 0
  await page.exposeFunction('noteShift', (value: number) => (shift += value))
  await page.addInitScript(() => {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        void (window as unknown as { noteShift: (v: number) => void }).noteShift(
          (entry as unknown as { value: number }).value,
        )
    }).observe({ type: 'layout-shift', buffered: true })
  })
  await page.goto('/sky')
  await expect(
    page.getByText(/^Tonight’s sky from Madrid\. This is the sky at 22:0\d\./),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'The Moon' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Planets' })).toBeVisible()
  await expect(page.getByRole('main').getByText(/Orion/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Diego’s stack' })).toBeVisible()
  await page.waitForTimeout(500)
  expect(shift).toBeLessThan(0.02)
  expect(await violations(page)).toEqual([])
})

test.describe('by day', () => {
  test.use({ testDate: Date.parse('2027-01-20T12:00:00Z') })
  test('it shows tonight, and says so', async ({ page }) => {
    await rememberPlain(page)
    await page.goto('/sky')
    await expect(page.getByText(/The sun is up; showing tonight at 22:00\./)).toBeVisible()
  })
})

test.describe('without scripting', () => {
  test.use({ javaScriptEnabled: false })
  test('it says what it would work out, and shows the stack', async ({ page }) => {
    await page.goto('/sky')
    await expect(page.getByText(/This page works out tonight’s sky for your city/)).toBeVisible()
    await expect(page.locator('main noscript')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Diego’s stack' })).toBeVisible()
  })
})

test('the sky and the way in pass axe, and say the same as the page', async ({ page }) => {
  await openHill(page)
  // The hero's texts lie on a canvas that axe can't see behind.
  expect(await violations(page, 'color-contrast')).toEqual([])
  await sign(page).press('Enter')
  await expectSky(page)
  expect(await violations(page, 'color-contrast')).toEqual([])
  const words = page.locator('.sky-hud .sr-only').filter({ hasText: 'Constellations' })
  await expect(words.getByRole('heading', { name: 'Constellations' })).toBeAttached()
  await expect(words).toContainText('Orion')
})
