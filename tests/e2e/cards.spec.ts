import type { Page } from '@playwright/test'
import { destinations } from '../../src/lib/destinations.ts'
import { FELL_IN } from '../../src/lib/labels.ts'
import { expect, flightHud, test } from './support/universe.ts'
import { expectAirborne, expectLanded, flyPaused, landAt } from './support/flight.ts'

// US2: what the cards hold and do (FR-023 to FR-025, contracts/landing-dom.md).
const card = (page: Page) => page.locator('.land-card')

/** Every text of the plain page's content, without its h1, intro line and "Next project" (FR-023). */
async function plainTexts(page: Page, path: string): Promise<string[]> {
  const html = await (await page.request.get(path)).text()
  return page.evaluate((source) => {
    const main = new DOMParser().parseFromString(source, 'text/html').querySelector('main')!
    for (const el of main.querySelectorAll('h1.page-title, .page-lead, script')) el.remove()
    for (const el of main.querySelectorAll('.card-actions'))
      if (el.textContent?.includes('Next project')) el.remove()
    const texts: string[] = []
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent!.replace(/\s+/g, ' ').trim()
      if (text && text !== '·') texts.push(text)
    }
    return texts
  }, html)
}

/** The card's whole text, tab by tab. */
async function cardText(page: Page): Promise<string> {
  const read = async () => (await page.locator('.land-scroll').textContent())!.replace(/\s+/g, ' ')
  let text = await read()
  for (const tab of (await page.getByRole('tab').all()).slice(1)) {
    await tab.click()
    text += ` ${await read()}`
  }
  return text
}

for (const [part, list] of [
  [
    'the fixed places',
    destinations.filter((d) => !/^\/(projects|experiments|extras)\//.test(d.id)),
  ],
  ['the missions', destinations.filter((d) => d.group === 'Projects')],
  ['the asteroids and probes', destinations.filter((d) => /^\/(experiments|extras)\//.test(d.id))],
] as const)
  test(`${part}: each card holds all of its plain page (SC-004)`, async ({ page }) => {
    test.setTimeout(180_000)
    await flyPaused(page, { reduce: true })
    for (const { id } of list) {
      await landAt(page, id)
      const text = await cardText(page)
      // The black hole's card says "Things that fell in" once, not over each project (FR-008).
      const expected = (await plainTexts(page, id)).filter(
        (text) => id !== '/dev/null' || text !== FELL_IN,
      )
      expect(expected.length, id).toBeGreaterThan(0)
      expect(
        expected.filter((t) => !text.includes(t)),
        id,
      ).toEqual([])
      await page.keyboard.press('Escape')
      await expectAirborne(page, id)
    }
  })

test('Next mission goes from the newest to the oldest and starts again (FR-025)', async ({
  page,
}) => {
  test.slow()
  const missions = destinations.filter((d) => d.group === 'Projects')
  await flyPaused(page, { reduce: true })
  await landAt(page, missions[0]!.id)
  for (const next of [...missions.slice(1), missions[0]!]) {
    await page.getByRole('button', { name: /Next mission/ }).click()
    await expect(flightHud(page)).toHaveAttribute('data-journey', /takingOff|flying/)
    await expectLanded(page, next.id)
    await expect(page.locator('#land-title')).toHaveText(next.name)
  }
})

test('Share copies the address and says so (FR-024)', async ({ page, isMobile, context }) => {
  test.skip(isMobile, 'a phone has its own share sheet')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await flyPaused(page, { reduce: true })
  await landAt(page, '/stack')
  await page.getByRole('button', { name: 'Share' }).click()
  await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible()
  await page.clock.runFor(20)
  await expect(page.locator('#announcer')).toHaveText('Link copied')
  expect(new URL(await page.evaluate(() => navigator.clipboard.readText())).pathname).toBe('/stack')
})

test('a resize keeps the scroll place, the picked role and the focus', async ({ page }) => {
  await flyPaused(page, { reduce: true })
  await page.setViewportSize({ width: 800, height: 500 })
  await landAt(page, '/experience')
  await expect(card(page)).not.toHaveAttribute('data-opening')
  const tab = page.getByRole('tab').nth(2)
  await tab.click()
  await page.locator('.land-scroll').evaluate((el) => (el.scrollTop = 40))
  await page.setViewportSize({ width: 390, height: 560 })
  await page.clock.runFor(200)
  await expect(tab).toHaveAttribute('aria-selected', 'true')
  await expect(tab).toBeFocused()
  expect(await page.locator('.land-scroll').evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  // A sheet along the bottom, at most 70 % of the height.
  const box = (await card(page).boundingBox())!
  expect(Math.round(box.x)).toBe(0)
  expect(Math.round(box.width)).toBe(390)
  expect(Math.round(box.y + box.height)).toBe(560)
  expect(box.height).toBeLessThanOrEqual(560 * 0.7 + 1)
})

for (const [what, width, height] of [
  ['320 px wide', 320, 640],
  ['a short narrow screen', 320, 400],
  ['200 % zoom on a laptop window', 640, 400],
] as const)
  test(`${what}: the card fits, scrolls inside itself, and Take off stays in reach`, async ({
    page,
  }) => {
    await flyPaused(page, { reduce: true })
    await page.setViewportSize({ width, height })
    await landAt(page, destinations.find((d) => d.group === 'Projects')!.id)
    const box = (await card(page).boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(width)
    // Never over the HUD bar, whose buttons still work by mouse and touch.
    const bottoms = await page
      .locator('.flight-bar button')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().bottom))
    expect(box.y).toBeGreaterThanOrEqual(Math.max(...bottoms))
    await expect(page.getByRole('button', { name: 'Take off' })).toBeInViewport({ ratio: 1 })
    const scroll = page.locator('.land-scroll')
    await expect(scroll).toHaveAttribute('tabindex', '0')
    expect(await scroll.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.getByRole('button', { name: 'Take off' }).click()
    await stepAway(page)
  })

test('400 % zoom: the sheet takes the whole screen, with room to read and every button in reach', async ({
  page,
}) => {
  await flyPaused(page, { reduce: true })
  await landAt(page, destinations.find((d) => d.group === 'Projects')!.id)
  // Opened: a resize would play the other size's opening.
  await expect(card(page)).not.toHaveAttribute('data-opening')
  await page.setViewportSize({ width: 320, height: 256 })
  const box = (await card(page).boundingBox())!
  expect([Math.round(box.y), Math.round(box.height)]).toEqual([0, 256])
  for (const control of await page.locator('.land-actions :is(button, a)').all())
    await expect(control).toBeInViewport({ ratio: 1 })
  const scroll = page.locator('.land-scroll')
  expect(await scroll.evaluate((el) => el.clientHeight)).toBeGreaterThanOrEqual(96)
  expect(await scroll.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
})

const stepAway = async (page: Page) => {
  await page.clock.runFor(200)
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'approaching')
}
