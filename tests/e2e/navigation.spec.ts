import { expect, test } from '@playwright/test'
import { sitePages } from '../../src/lib/site-map.ts'
import { rememberPlain } from './support/plain.ts'

// The plain pages themselves (feature 004: a place's address arrives in the universe).
test.beforeEach(({ page }) => rememberPlain(page))

// FR-004, D-042, SC-005, FR-007
const laptopLinks = ['Projects', 'Experience', 'About', 'Contact', 'Map']

test('header links: five on a laptop, Map only on a phone (D-042)', async ({ page }, info) => {
  await page.goto('/about')
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const name of laptopLinks) {
    const link = nav.getByRole('link', { name, exact: true })
    if (info.project.name === 'phone' && name !== 'Map') await expect(link).toBeHidden()
    else await expect(link).toBeVisible()
  }
})

test('the current page is marked in the header', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'the phone header has Map only')
  await page.goto('/experience')
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Experience' }),
  ).toHaveAttribute('aria-current', 'page')
})

test('the home page and the map are one step from every page', async ({ page }) => {
  for (const { path } of sitePages) {
    await page.goto(path)
    await expect(page.locator('header a[href="/"]').first()).toBeVisible()
    await expect(page.locator('header a[href="/system"]').first()).toBeVisible()
  }
})

test('every page is at most 2 steps away (SC-005): the home page links to them, and the map to the sky', async ({
  page,
}) => {
  await page.goto('/')
  const hrefs = new Set(
    await page
      .locator('a[href^="/"]')
      .evaluateAll((links) => links.map((a) => a.getAttribute('href')!.split('#')[0] || '/')),
  )
  const missing = sitePages.map((p) => p.path).filter((path) => !hrefs.has(path))
  // Tonight's sky is on the map (feature 009, FR-027), which every page links to.
  expect(missing).toEqual(['/sky'])
  await page.goto('/system')
  await expect(page.locator('main a[href="/sky"]')).toBeVisible()
})

test('home sections link to their item pages', async ({ page }) => {
  await page.goto('/')
  for (const section of ['projects', 'experiments', 'extras']) {
    const links = page.locator(`#${section} a[href^="/${section}/"]`)
    expect(await links.count()).toBeGreaterThan(0)
  }
})

test('no links to things that do not exist yet (FR-007); the terminal is a button', async ({
  page,
}) => {
  for (const path of ['/', '/about', '/system']) {
    await page.goto(path)
    await expect(page.getByRole('link', { name: /terminal|cursor/i })).toHaveCount(0)
    await expect(page.locator('header').getByRole('button', { name: 'Terminal' })).toBeVisible()
  }
})
