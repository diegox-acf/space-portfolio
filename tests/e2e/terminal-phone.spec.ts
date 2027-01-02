import type { Page } from '@playwright/test'
import { projects } from '../../content/index.ts'
import { expect, test } from './support/universe.ts'
import { useWideFonts } from './support/fonts.ts'
import { expectLanded, flyPaused } from './support/flight.ts'
import { choose } from './support/menu.ts'
import {
  chip,
  commandLine,
  expectClosed,
  lastBlock,
  open,
  poweredOff,
  run,
  showOnly,
  terminal,
} from './support/terminal.ts'

// Feature 005, US3 (quickstart 14 to 16): the phone layout P2, its chips, and the space a phone's
// keyboard leaves. A keyboard itself can't be opened here: `showOnly` does what one does to the page.
const first = projects[0]!.slug
const output = (page: Page) => page.getByRole('log', { name: 'Output' })
const off = (page: Page) => page.getByRole('button', { name: /^OFF/ })
const chips = (page: Page) => page.getByRole('list', { name: 'Commands' })
const strip = (page: Page) => page.locator('.terminal-panel')

/** Open over a plain page, once it has come on and the boot log is over. */
async function ready(page: Page) {
  await page.goto('/colophon')
  await open(page)
  await page.keyboard.press('Shift')
  await expect(terminal(page)).toHaveAttribute('data-entered')
  await page.evaluate(() => document.fonts.ready)
}
const lines = (page: Page) =>
  output(page).evaluate((el) => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight))
const box = async (page: Page, of: ReturnType<typeof chips>) => {
  const found = await of.boundingBox()
  expect(found).not.toBeNull()
  return { ...found!, bottom: found!.y + found!.height, right: found!.x + found!.width }
}
/** The first line on the screen, counted in the last block. */
const reading = (page: Page) =>
  output(page).evaluate((element) => {
    const { top } = element.getBoundingClientRect()
    const all = [...element.querySelectorAll('.terminal-block:last-child > *')]
    return all.findIndex((line) => line.getBoundingClientRect().bottom > top + 2)
  })
const endShows = (page: Page) =>
  output(page).evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop <= 1)

test.describe('on a phone', () => {
  test.beforeEach(({ isMobile }) => {
    test.skip(!isMobile, 'the phone layout')
  })

  test('four taps from the flight to a landing, and the keyboard stays closed (SC-003)', async ({
    page,
  }) => {
    test.slow() // many frames stepped under software WebGL
    await flyPaused(page, { reduce: true })
    await choose(page, 'Terminal')
    await expect(output(page)).toBeFocused()
    for (const [name, says] of [
      ['projects/', 'cd projects'],
      [first, projects[0]!.role],
      [`open ${first}`, '› AUTOPILOT ENGAGED'],
    ]) {
      await chip(page, name!).tap()
      await expect(lastBlock(page)).toContainText(says!)
      await expect(commandLine(page)).not.toBeFocused()
    }
    await poweredOff(page)
    await expectLanded(page, `/projects/${first}`)
  })

  test('the screen goes from edge to edge, with 18 lines or more', async ({ page }) => {
    await ready(page)
    const { width, height } = page.viewportSize()!
    const screen = await box(page, page.locator('.terminal-screen'))
    expect([screen.x, screen.y, screen.right]).toEqual([0, 0, width])
    expect((await box(page, strip(page))).bottom).toBeCloseTo(height, 0)
    await expect(page.locator('.terminal-lamps:visible')).toHaveCount(1)
    await expect(page.locator('.terminal-lamps:visible')).toHaveAttribute('data-name', 'DATA')
    await expect(page.locator('.terminal-switches')).toBeHidden()
    // Name plate and Off on top, clear of the text.
    const text = await box(page, output(page))
    for (const top of [off(page), page.locator('.terminal-plate')])
      expect((await box(page, top)).bottom).toBeLessThanOrEqual(text.y)
    expect(await lines(page)).toBeGreaterThanOrEqual(18)
  })

  test('above the keyboard: the command line and the chips, 10 lines, the place kept (quickstart 15)', async ({
    page,
  }) => {
    await ready(page)
    const { height } = page.viewportSize()!
    const above = height - 300
    await run(page, 'cat experience')
    // Somewhere in the middle: at the end, the end would stay in view instead.
    await output(page).evaluate((el) => el.scrollBy(0, el.clientHeight / 2))
    await expect(page.locator('.terminal-more')).toHaveAttribute('data-on', 'true')
    const before = await reading(page)
    expect(before).toBeGreaterThan(0)
    await commandLine(page).tap()
    await expect(commandLine(page)).toBeFocused()
    await showOnly(page, above)
    await expect.poll(async () => (await box(page, strip(page))).bottom).toBeCloseTo(above, 0)
    for (const part of [commandLine(page), chips(page)])
      expect((await box(page, part)).bottom).toBeLessThanOrEqual(above)
    expect(await lines(page)).toBeGreaterThanOrEqual(10)
    await expect.poll(() => reading(page)).toBe(before)
    // A chip leaves the keyboard open.
    await chip(page, 'ls').tap()
    await expect(lastBlock(page)).toContainText('projects/')
    await expect(commandLine(page)).toBeFocused()
    // The end, once it shows, stays in view.
    expect(await endShows(page)).toBe(true)
    await showOnly(page, height)
    await expect.poll(async () => (await box(page, strip(page))).bottom).toBeCloseTo(height, 0)
    await showOnly(page, above)
    await expect.poll(async () => (await box(page, strip(page))).bottom).toBeCloseTo(above, 0)
    await expect.poll(() => endShows(page)).toBe(true)
  })

  test('a small phone shows 15 lines, and 5 above its keyboard (SC-006, D-114)', async ({
    page,
  }) => {
    // An iPhone SE between Safari's bars.
    await page.setViewportSize({ width: 375, height: 553 })
    await ready(page)
    expect(await lines(page)).toBeGreaterThanOrEqual(15)
    await commandLine(page).tap()
    await showOnly(page, 300)
    await expect.poll(async () => (await box(page, strip(page))).bottom).toBeCloseTo(300, 0)
    for (const part of [commandLine(page), chips(page), off(page)]) await expect(part).toBeVisible()
    expect(await lines(page)).toBeGreaterThanOrEqual(5)

    // What the void eats is drawn as small as there is room for (feature 006, terminal.md).
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await run(page, 'echo "🐛 my old bug" > /dev/null')
    const drawing = output(page).locator('.terminal-feeding')
    await expect(drawing).toBeInViewport({ ratio: 0.99 })
    await expect(drawing).toHaveCount(0, { timeout: 8000 })
    await expect(output(page)).toContainText('[ok] 0 bytes kept')
    expect(await endShows(page)).toBe(true)
  })

  test('on its side: everything; with the keyboard three lines, and Off beside the command line (D-112)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 839, height: 380 })
    await ready(page)
    for (const part of [commandLine(page), chips(page), strip(page), off(page)])
      await expect(part).toBeInViewport({ ratio: 1 })
    expect(await lines(page)).toBeGreaterThanOrEqual(3)
    for (const visible of [250, 126]) {
      await showOnly(page, visible)
      await expect(terminal(page)).toHaveAttribute('data-short')
      await expect(chips(page)).toHaveCount(0)
      await expect(strip(page)).toBeHidden()
      expect(await lines(page), `${visible} px`).toBeGreaterThanOrEqual(3)
      const [line, power] = [await box(page, commandLine(page)), await box(page, off(page))]
      expect(line.right).toBeLessThanOrEqual(power.x)
      expect(Math.abs(line.y - power.y)).toBeLessThan(2)
      expect(power.bottom).toBeLessThanOrEqual(visible + 0.5)
      expect(power.height).toBeGreaterThanOrEqual(44)
    }
    await showOnly(page, 380)
    await expect(chips(page)).toBeVisible()
    await off(page).tap()
    await expectClosed(page)
  })

  test('at 320 px nothing slides sideways but the chips, and open is in view after reading (quickstart 16)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await ready(page)
    // The way to the projects shows without sliding.
    await expect(chip(page, 'projects/')).toBeInViewport({ ratio: 1 })
    await useWideFonts(page)
    await expect(chip(page, 'projects/')).toBeInViewport({ ratio: 1 })
    await chip(page, 'projects/').tap()
    const last = chip(page, 'exit')
    await last.scrollIntoViewIfNeeded()
    expect(await chips(page).evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    await chip(page, projects.at(-1)!.slug).tap()
    await expect(chip(page, `open ${projects.at(-1)!.slug}`)).toBeInViewport({ ratio: 1 })
    for (const command of ['help', 'ls', 'colophon']) await run(page, command)
    const wide = await page
      .locator('.terminal, .terminal-console, .terminal-output, .terminal-line, .terminal-chin')
      .evaluateAll((all) => all.filter((el) => el.scrollWidth > el.clientWidth).length)
    expect(wide).toBe(0)
  })

  test('a tap on the glass opens no keyboard, one on the command line’s row does (D-107)', async ({
    page,
  }) => {
    await ready(page)
    await output(page).tap()
    await expect(commandLine(page)).not.toBeFocused()
    await page.locator('.terminal-prompt').last().tap()
    await expect(commandLine(page)).toBeFocused()
  })

  test('a tablet: the console of a laptop, above its keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 })
    await ready(page)
    await expect(output(page)).toBeFocused()
    await expect(chips(page)).toHaveCount(0)
    await expect(page.locator('.terminal-switches')).toBeVisible()
    expect((await box(page, off(page))).height).toBeGreaterThanOrEqual(44)
    await showOnly(page, 760)
    const console = page.locator('.terminal-console')
    await expect.poll(async () => (await box(page, console)).bottom).toBeLessThan(760)
    await expect(page.locator('.terminal-switches')).toBeVisible()
    expect(await lines(page)).toBeGreaterThanOrEqual(10)
  })
})

test('from a laptop’s size to a phone’s and back: text, typed line and focus stay', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'a window that changes size')
  await ready(page)
  await run(page, 'ls projects')
  const printed = await output(page).getByRole('button').allTextContents()
  await commandLine(page).fill('cat pro')
  for (const [width, phone] of [
    [600, true],
    [1280, false],
  ] as const) {
    await page.setViewportSize({ width, height: 800 })
    await expect(chips(page)).toHaveCount(phone ? 1 : 0)
    await expect(commandLine(page)).toBeFocused()
    await expect(commandLine(page)).toHaveValue('cat pro')
    expect(await output(page).getByRole('button').allTextContents()).toEqual(printed)
    await expect(commandLine(page)).toBeInViewport({ ratio: 1 })
  }
})

test('at 200 % zoom: the chips by keyboard, and one that goes gives the focus back', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'browser zoom on a laptop window')
  await page.setViewportSize({ width: 640, height: 400 })
  await ready(page)
  await expect(commandLine(page)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(chip(page, 'help')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(lastBlock(page)).toContainText('what is here')
  await expect(chip(page, 'help')).toBeFocused()
  await chip(page, 'projects/').focus()
  await expect(chip(page, 'projects/')).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Enter')
  await expect(terminal(page)).toHaveAttribute('data-cwd', '/projects')
  await expect(commandLine(page)).toBeFocused()
})
