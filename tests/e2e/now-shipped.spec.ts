import AxeBuilder from '@axe-core/playwright'
import type { Locator, Page } from '@playwright/test'
import { nowItems, nowSlugs, projects, shippedFrom } from '../../content/index.ts'
import { flyPaused, foldAutopilot } from './support/flight.ts'
import { useWideFonts } from './support/fonts.ts'
import { open, poweredOff, run } from './support/terminal.ts'
import { rememberPlain } from './support/plain.ts'
import { expect, test } from './support/universe.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// Feature 007, US3 (quickstart 12 to 21): the stamp on a project that began on /now, and the one
// message for a returning visitor. The terminal and every mix of seen and shipped items:
// tests/component/{terminal-text,terminal-console,news-note}.test.tsx, tests/unit/seen-now.test.ts.

const from = (shipped: boolean) =>
  projects.find((project) => shippedFrom(project.slug).length > 0 === shipped)
const mission = from(true)
const item = mission && shippedFrom(mission.slug)[0]
const path = `/projects/${mission?.slug}`
const STAMP = `From /now ${item?.started}`
const TEXT = `New mission: ${mission?.title} was on /now last time you were here.`

const visible = nowItems.map(({ slug }) => slug)
/** The visible items and this one, seen last time. */
const before = JSON.stringify([...visible, item?.slug])
/** What stays once the mission is known: an empty list leaves no key. */
const after = visible.length > 0 ? JSON.stringify(visible) : null

test.skip(!mission, 'Nothing in content/now.ts has shipped')

const seen = (page: Page) => page.evaluate(() => localStorage.getItem('sp:now'))
const note = (page: Page) => page.locator('.news-note')

/** A visitor who has flown before, with this list from last time: only the first load stores it. */
const returning = (page: Page, stored = before) =>
  page.addInitScript((list) => {
    if (sessionStorage.getItem('returning')) return
    sessionStorage.setItem('returning', '1')
    localStorage.setItem('sp:hints', '["flight"]')
    localStorage.setItem('sp:now', list)
  }, stored)

async function expectNoViolations(page: Page, root: string, { contrast = true } = {}) {
  const axe = new AxeBuilder({ page }).include(root)
  const { violations } = await (contrast ? axe : axe.disableRules(['color-contrast'])).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
}

/** The turned stamp touches no other text of its card, and stays inside it. */
async function expectClear(card: Locator) {
  const { overlaps, inside } = await card.evaluate((root) => {
    const stamp = root.querySelector('.card-stamp')!
    const box = stamp.getBoundingClientRect()
    const overlaps: string[] = []
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const node = walker.currentNode
      if (stamp.contains(node) || !node.textContent?.trim()) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const r of range.getClientRects())
        if (r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top)
          overlaps.push(node.textContent)
    }
    const outer = root.getBoundingClientRect()
    return { overlaps, inside: box.left >= outer.left && box.right <= outer.right }
  })
  expect(overlaps).toEqual([])
  expect(inside).toBe(true)
}

test.describe('the stamp on the plain page', () => {
  test.beforeEach(({ page }) => rememberPlain(page))

  test('says where the project began, at every width and with any title; others have none', async ({
    page,
  }) => {
    await page.goto(path)
    const card = page.locator('main .card')
    await expect(card.locator('.card-stamp')).toHaveText(STAMP)
    await expectNoViolations(page, 'main')
    const height = page.viewportSize()!.height
    const check = async () => {
      for (const width of [page.viewportSize()!.width, 640, 320]) {
        await page.setViewportSize({ width, height })
        await expectClear(card)
        // No scrolling sideways (1.4.10).
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      }
    }
    await check()
    await useWideFonts(page)
    await check()
    await card.locator('.card-title').evaluate((title) => {
      title.textContent =
        'A billing platform for every plan and every country Donaudampfschifffahrt'
    })
    await check()

    const other = from(false)
    if (!other) return
    await page.goto(`/projects/${other.slug}`)
    await expect(page.locator('main .card')).toBeVisible()
    await expect(page.locator('.card-stamp')).toHaveCount(0)
  })

  test('forced colours keep its frame and its words', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.goto(path)
    const stamp = page.locator('.card-stamp')
    await expect(stamp).toBeVisible()
    await expect(stamp).toHaveCSS('border-top-style', 'solid')
    await expectNoViolations(page, 'main', { contrast: false })
  })

  test('/now is remembered on the device as slugs, the mission forgets its own; nothing is sent', async ({
    page,
  }) => {
    const sent: string[] = []
    page.on('request', (request) => {
      // What a request could carry: its query and its body. A slug can be part of a file's name.
      const carried = `${new URL(request.url()).search} ${request.postData() ?? ''}`
      if (request.method() !== 'GET' || nowSlugs.some((slug) => carried.includes(slug)))
        sent.push(`${request.url()} ${carried}`)
    })
    await page.goto('/')
    expect(await seen(page)).toBeNull()
    await page.goto('/now')
    await expect.poll(() => seen(page)).toBe(after)
    await page.evaluate((all) => localStorage.setItem('sp:now', all), before)
    await page.goto(path)
    await expect.poll(() => seen(page)).toBe(after)
    expect(sent).toEqual([])
  })
})

test.describe('the mission’s card, by a shared link', () => {
  test.use({ patient: true })

  test('has the stamp, clear of the text, and tells the visitor', async ({ page }) => {
    test.slow()
    await returning(page)
    await page.goto(path)
    await expect(page.locator('.flight-hud')).toHaveAttribute('data-journey', 'landed', {
      timeout: 60_000,
    })
    const card = page.locator('.land-card')
    await expect(card).not.toHaveAttribute('data-opening')
    await expect(card.locator('.card-stamp')).toHaveText(STAMP)
    await expectClear(card.locator('.card').first())
    await useWideFonts(page)
    await expectClear(card.locator('.card').first())
    await expectNoViolations(page, '.land-card')
    expect(await seen(page)).toBe(after)
  })
})

test('a returning visitor hears once, in a quiet flight, that an item has shipped', async ({
  page,
}) => {
  test.slow()
  await returning(page)
  await flyPaused(page)
  await foldAutopilot(page)
  await page.clock.runFor(1500)
  // Another note speaks: the two quiet seconds begin again after it.
  await page.keyboard.press('c')
  await expect(page.locator('.camera-note')).toBeVisible()
  await page.clock.runFor(1500)
  await expect(note(page)).toHaveCount(0)
  await expect
    .poll(
      async () => {
        await page.clock.runFor(200)
        return note(page).count()
      },
      { intervals: [0], timeout: 30_000 },
    )
    .toBe(1)
  await expect(note(page)).toHaveText(TEXT)
  await expect(page.locator('#announcer')).toHaveText(TEXT)
  expect(await seen(page)).toBe(after)
  // The flight goes on, and the focus stays.
  await expect(page.locator('.flight-hud')).toHaveAttribute('data-journey', 'flying')
  await expect(page.locator('#flight-area')).toBeFocused()
  await expect(page).toHaveURL(/\/system$/)

  // It fits under the bar, on the narrowest phone and with a wide font too.
  const size = page.viewportSize()!
  const expectFits = async () => {
    const width = page.viewportSize()!.width
    const box = (await note(page).boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(width)
    const bottoms = await page
      .locator('.flight-bar button')
      .evaluateAll((all) => all.map((button) => button.getBoundingClientRect().bottom))
    expect(box.y).toBeGreaterThanOrEqual(Math.max(...bottoms))
  }
  await expectFits()
  await page.setViewportSize({ width: 320, height: 640 })
  await useWideFonts(page)
  await expectFits()
  await page.setViewportSize(size)

  // The terminal covers the flight: it steps back, and shows the rest afterwards.
  await open(page)
  await expect(note(page)).toHaveCount(0)
  await page.keyboard.press('Escape')
  await poweredOff(page)
  await page.clock.runFor(2200)
  await expect(note(page)).toHaveText(TEXT)
  // axe waits on timers, so the clock runs from here; the rest of the message is still up.
  await page.clock.resume()
  await expectNoViolations(page, '.flight-hud')
  await expect(note(page)).toHaveCount(0, { timeout: 30_000 })

  // Never again.
  await page.reload()
  await expect(page.locator('.flight-hud')).toHaveAttribute('data-journey', 'flying', {
    timeout: 60_000,
  })
  await page.waitForTimeout(3000)
  await expect(note(page)).toHaveCount(0)
})

test('rubbish in the store: no message and no error', async ({ page }) => {
  test.slow()
  await returning(page, `["${item?.slug}"`)
  await flyPaused(page)
  await foldAutopilot(page)
  await page.clock.runFor(motion.news.wait + 1000)
  await expect(note(page)).toHaveCount(0)
})

test('with storage blocked, reading /now and flying on: no message and no error', async ({
  page,
}) => {
  test.slow()
  await page.addInitScript(() => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError')
    }
    Object.defineProperty(window, 'localStorage', { get: blocked, configurable: true })
  })
  await flyPaused(page)
  await foldAutopilot(page)
  await open(page)
  await run(page, 'cat now')
  await page.keyboard.press('Escape')
  await poweredOff(page)
  // Nothing remembers the first flight's hint either: it speaks first.
  await page.clock.runFor(motion.hud.hint + motion.news.wait + 1000)
  await expect(page.locator('.flight-hint')).toHaveCount(0)
  await expect(note(page)).toHaveCount(0)
  await expect(page.locator('.flight-hud')).toHaveAttribute('data-journey', 'flying')
})
