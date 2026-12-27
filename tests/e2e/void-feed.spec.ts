import type { Page } from '@playwright/test'
import { projects } from '../../content/index.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import {
  expectAirborne,
  expectLanded,
  flyPaused,
  landAt,
  pickInAutopilot,
} from './support/flight.ts'
import { showOnly } from './support/terminal.ts'
import { expect, flightHud, test } from './support/universe.ts'

// Feature 006, US2: the texts that fall in, and feeding the void (contracts/void-dom.md, quickstart
// 11 to 19). The page's clock is stepped, so every effect plays the same on a slow machine.
const VOID = '/dev/null'
const SECRET = 'my-monday-meeting-4711'
const FAMILY = '👨‍👩‍👧'
const card = (page: Page) => page.getByRole('dialog')
const field = (page: Page) => page.locator('.land-card .void-input')
const button = (page: Page) => card(page).getByRole('button', { name: 'Feed the void' })
const says = (page: Page) => card(page).getByRole('status')
const ink = (page: Page) => page.locator('.universe-ink')

/** How many pixels of the ink canvas are painted inside a box, in CSS pixels. */
const painted = (page: Page, box?: { x: number; y: number; width: number; height: number }) =>
  ink(page).evaluate((element, area) => {
    const canvas = element as HTMLCanvasElement
    const k = canvas.width / canvas.clientWidth
    const { x, y, width, height } = area ?? {
      x: 0,
      y: 0,
      width: canvas.clientWidth,
      height: canvas.clientHeight,
    }
    const { data } = canvas
      .getContext('2d')!
      .getImageData(x * k, y * k, Math.max(1, width * k), Math.max(1, height * k))
    let count = 0
    for (let i = 3; i < data.length; i += 4) if (data[i]! > 40) count++
    return count
  }, box)

async function atTheHole(page: Page, options?: { reduce?: boolean }) {
  await flyPaused(page, options)
  await landAt(page, VOID)
}

test('the stream: words around the hole that change, never under the card once they can be read (quickstart 11)', async ({
  page,
  isMobile,
}) => {
  test.slow() // many frames stepped under software WebGL
  await flyPaused(page)
  await expect(ink(page)).toBeHidden()
  await landAt(page, VOID)
  await expect(ink(page)).toBeVisible()
  // What came in while the ship was still on its way may drift under the card for a moment.
  await page.clock.runFor(4000)
  const box = (await card(page).boundingBox())!
  const seen = new Set<number>()
  for (let i = 0; i < 6; i++) {
    await page.clock.runFor(700)
    const all = await painted(page)
    expect(all).toBeGreaterThan(200)
    seen.add(all)
    if (!isMobile) {
      // Letters that ride the disk go behind the card with it; above and below it are the words.
      const { width, height } = page.viewportSize()!
      const disk = { top: height * 0.53 - 100, bottom: height * 0.53 + 100 }
      const beside = { x: box.x, width: width - box.x }
      expect(await painted(page, { ...beside, y: 0, height: disk.top })).toBe(0)
      expect(await painted(page, { ...beside, y: disk.bottom, height: height - disk.bottom })).toBe(
        0,
      )
    }
  }
  expect(seen.size).toBeGreaterThan(3)
  await expect(ink(page)).toHaveAttribute('aria-hidden', 'true')

  // Back home there is nothing of it left.
  await page.keyboard.press('Escape')
  await expectAirborne(page, VOID)
  await landAt(page, `/projects/${projects[0]!.slug}`)
  await expect(ink(page)).toBeHidden()
})

test('feeding: the field empties, the text is slurped in, and it says so within 4 s; nothing leaves the browser (quickstart 12, 18, SC-004, SC-005)', async ({
  page,
  isMobile,
}) => {
  test.slow()
  const sent: string[] = []
  page.on('request', (request) => sent.push(`${request.url()} ${request.postData() ?? ''}`))
  const logged: string[] = []
  page.on('console', (message) => logged.push(message.text()))
  await atTheHole(page)
  const address = page.url()
  const steps = await page.evaluate(() => history.length)
  await expect(button(page)).toBeVisible()
  await field(page).fill(SECRET)
  await field(page).press('Enter')
  await expect(field(page)).toHaveValue('')
  await expect(says(page)).toHaveText('')
  await page.clock.runFor(400)
  // It hangs above the hole first, in one line.
  const { width } = page.viewportSize()!
  const above = isMobile
    ? { x: 0, y: 72, width: width * 0.6, height: 24 }
    : { x: 0, y: 100, width: 800, height: 36 }
  expect(await painted(page, above)).toBeGreaterThan(400)
  if (isMobile) await expect(button(page)).toBeFocused()
  else await expect(field(page)).toBeFocused()
  await page.clock.runFor(3700)
  await expect(says(page)).toHaveText('Eaten. 0 bytes kept.')
  await page.clock.runFor(4200)
  await expect(says(page)).toHaveText('')

  expect(page.url()).toBe(address)
  expect(await page.evaluate(() => history.length)).toBe(steps)
  const kept = await page.evaluate(() =>
    [
      ...Object.entries(localStorage),
      ...Object.entries(sessionStorage),
      document.cookie,
      document.title,
      JSON.stringify(history.state),
      document.documentElement.outerHTML,
    ].join('\n'),
  )
  for (const text of [...sent, ...logged, kept]) expect(text).not.toContain(SECRET)
})

test('spaces, a long text, whole signs, code as typed; four quickly (quickstart 13, 14)', async ({
  page,
}) => {
  test.slow()
  await atTheHole(page)
  await field(page).fill('   ')
  await field(page).press('Enter')
  await expect(field(page)).toHaveValue('   ')
  await field(page).fill('x'.repeat(80))
  await expect(field(page)).toHaveValue('x'.repeat(60))
  await field(page).fill(FAMILY.repeat(61))
  await expect(field(page)).toHaveValue(FAMILY.repeat(60))

  for (const text of ['<b id="fed">x</b>', 'שלום', FAMILY]) {
    await field(page).fill(text)
    await button(page).click()
    await expect(field(page)).toHaveValue('')
  }
  expect(await page.locator('#fed').count()).toBe(0)
  await field(page).fill('the fourth')
  await field(page).press('Enter')
  await expect(field(page)).toHaveValue('the fourth')
  await expect(says(page)).toHaveText('Still chewing. One moment.')
  await page.clock.runFor(4100)
  await field(page).press('Enter')
  await expect(field(page)).toHaveValue('')
})

test('flight keys are typed in the field; Esc takes off, and what is being eaten goes on (quickstart 15)', async ({
  page,
}) => {
  test.slow()
  await atTheHole(page)
  await field(page).focus()
  await page.keyboard.type('efc` ')
  await expect(field(page)).toHaveValue('efc` ')
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await field(page).press('Enter')
  await page.keyboard.press('Escape')
  await expectAirborne(page, VOID)
  await expect(ink(page)).toBeVisible()
})

test('above a phone’s keyboard: the field and its button; sent, the sheet comes back (quickstart 16)', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'a phone')
  test.slow()
  await atTheHole(page)
  const { height } = page.viewportSize()!
  const low = async () => (await card(page).boundingBox())!
  // The sheet slides in by the browser's own clock, not the page's.
  await page.clock.runFor(motion.duration.open + 100)
  await card(page).evaluate((sheet) =>
    Promise.all(sheet.getAnimations().map((animation) => animation.finished)),
  )
  const before = await low()
  await field(page).tap()
  await showOnly(page, height - 300)
  for (const part of [field(page), button(page)]) {
    const box = (await part.boundingBox())!
    expect(box.y).toBeGreaterThan(0)
    expect(box.y + box.height).toBeLessThanOrEqual(height - 300)
  }
  await field(page).fill('node_modules')
  await field(page).press('Enter')
  await expect(field(page)).not.toBeFocused()
  await showOnly(page, height)
  expect((await low()).y).toBeCloseTo(before.y, 0)
})

test('reduced motion: the words stand still, a text hangs there and fades (quickstart 28)', async ({
  page,
  isMobile,
}) => {
  test.slow()
  await atTheHole(page, { reduce: true })
  await page.clock.runFor(1500)
  const still = await painted(page)
  expect(still).toBeGreaterThan(200)
  await page.clock.runFor(1500)
  expect(await painted(page)).toBe(still)
  await field(page).fill('my old plans')
  await field(page).press('Enter')
  await page.clock.runFor(1000)
  const shown = await painted(page)
  expect(shown).toBeGreaterThan(still)
  await page.clock.runFor(400)
  expect(await painted(page)).toBe(still)
  await expect(says(page)).toHaveText('Eaten. 0 bytes kept.')
  if (!isMobile) await expect(field(page)).toBeFocused()
})

test.describe('the plain page (quickstart 17)', () => {
  const plain = (page: Page) => page.getByRole('textbox', { name: 'Feed the void' })

  for (const reduce of [false, true])
    test(`a hole in the field swallows it${reduce ? ', faded under reduced motion' : ''}; nothing is kept`, async ({
      page,
    }) => {
      if (reduce) await page.emulateMedia({ reducedMotion: 'reduce' })
      const sent: string[] = []
      await page.goto(VOID)
      await expect(plain(page)).toBeVisible()
      page.on('request', (request) => sent.push(`${request.url()} ${request.postData() ?? ''}`))
      await plain(page).fill(SECRET)
      await plain(page).press('Enter')
      await expect(plain(page)).toHaveValue('')
      await expect(page.locator('.void-swallow')).toHaveAttribute('aria-hidden', 'true')
      await expect(page.locator('.void-feed').getByRole('status')).toHaveText(
        'Eaten. 0 bytes kept.',
        { timeout: 4000 },
      )
      await expect(page.locator('.void-swallow')).toHaveCount(0)
      const kept = await page.evaluate(
        () => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]) + document.cookie,
      )
      for (const text of [...sent, page.url(), kept]) expect(text).not.toContain(SECRET)
    })

  test('without JavaScript there is no field', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto(VOID)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('/dev/null')
    await expect(page.locator('input:not([type=checkbox]), form')).toHaveCount(0)
    await context.close()
  })
})

test('a trip away ends a text without a word (FR-012)', async ({ page }) => {
  test.slow()
  await atTheHole(page)
  await field(page).fill('unfinished')
  await field(page).press('Enter')
  await page.keyboard.press('Escape')
  await expectAirborne(page, VOID)
  await pickInAutopilot(page, '/about')
  await expectLanded(page, '/about')
  await expect(flightHud(page)).toHaveAttribute('data-area', 'system')
  await expect(ink(page)).toBeHidden()
})
