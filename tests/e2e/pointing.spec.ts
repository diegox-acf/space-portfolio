import { knob } from './support/touch.ts'
import type { Page } from '@playwright/test'
import { projects } from '../../content/index.ts'
import { destinations } from '../../src/lib/destinations.ts'
import { buildScenery } from '../../src/universe/logic/world.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import {
  expectAirborne,
  expectLanded,
  flyPaused,
  foldAutopilot,
  goByPressing,
  labelCentre,
  landAt,
} from './support/flight.ts'
import { choose } from './support/menu.ts'
import { expect, flightHud, test } from './support/universe.ts'

// Feature 004, US4: knowing what a place is before going there (FR-012 to FR-016, quickstart 20, 21,
// contracts/landing-dom.md › Reticle and label).
const label = (page: Page) => page.locator('.place-label')
const reticle = (page: Page) => page.locator('.reticle')
const NAMES = new Map([
  ...destinations.map((d) => [d.id, d.name] as const),
  ...buildScenery({ projects }).map((s) => [s.id as string, s.name] as const),
])

/** The next camera view, settled. */
async function nextCamera(page: Page) {
  await choose(page, 'Camera')
  await page.clock.runFor(1500)
}

/** Points the mouse at a place's name. */
async function pointAt(page: Page, id: string) {
  const at = await labelCentre(page, id)
  await page.mouse.move(at.x, at.y)
  await page.clock.runFor(400)
}

/** The label is all on screen, and so is its shadow. */
async function expectOnScreen(page: Page, id: string) {
  const box = (await label(page).boundingBox())!
  const { width, height } = page.viewportSize()!
  expect(box.x, id).toBeGreaterThanOrEqual(0)
  expect(box.y, id).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width, id).toBeLessThanOrEqual(width)
  expect(box.y + box.height, id).toBeLessThanOrEqual(height)
}

test.describe('with a mouse', () => {
  test.skip(({ isMobile }) => isMobile, 'a phone has no pointer to hover with')

  test('every place in view says its name and kind, on screen, in every camera', async ({
    page,
  }) => {
    test.slow() // many frames stepped under software WebGL
    await flyPaused(page)
    await foldAutopilot(page)
    const kinds = new Set<string>()
    for (let view = 0; view < 3; view++) {
      const bar = (await page.locator('.flight-bar').boundingBox())!
      const { width, height } = page.viewportSize()!
      const ids = await page
        .locator('.flight-label:not([hidden])')
        .evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.dest!))
      for (const id of ids) {
        await page.mouse.move(width / 2, height - 5)
        const at = await labelCentre(page, id)
        // Behind the bar, or past the edge: nothing to point at.
        if (at.y < bar.y + bar.height || at.y > height || at.x < 0 || at.x > width) continue
        await page.mouse.move(at.x, at.y)
        await page.clock.runFor(100)
        // Another name may be printed over this one: whatever is on top answers.
        const on = (await flightHud(page).getAttribute('data-hover'))!
        expect(on, id).toBeTruthy()
        await expect(reticle(page)).toBeVisible()
        await expect(label(page).locator('.place-label-name')).toHaveText(NAMES.get(on)!)
        const kind = await label(page).locator('.place-label-kind').innerText()
        expect(kind, on).not.toBe('')
        kinds.add(kind)
        await expectOnScreen(page, on)
      }
      await nextCamera(page)
    }
    expect(kinds.size).toBeGreaterThanOrEqual(8)
  })

  test('the place grows, its orbit lights and its own name steps aside; all of it goes with the pointer', async ({
    page,
    three,
  }) => {
    test.slow() // many frames stepped under software WebGL
    await flyPaused(page)
    await foldAutopilot(page)
    await pointAt(page, '/contact')
    await expect(flightHud(page)).toHaveAttribute('data-hover', '/contact')
    await expect(label(page)).toContainText('Earth · home')
    await expect(page.locator('.flight-label[data-dest="/contact"]')).toHaveCSS(
      'visibility',
      'hidden',
    )
    expect((await three.transform('body:earth'))!.scale).toBeCloseTo(motion.pointing.grow, 2)
    expect((await three.transform('orbit-lit'))!.visible).toBe(true)
    // Onto the speaker: the sky has no pointer any more.
    await page.getByRole('button', { name: 'Mute' }).hover()
    await page.clock.runFor(600)
    await expect(flightHud(page)).not.toHaveAttribute('data-hover')
    await expect(label(page)).toHaveCount(0)
    await expect(reticle(page)).toHaveCount(0)
    expect((await three.transform('body:earth'))!.scale).toBeCloseTo(1, 2)
    expect((await three.transform('orbit-lit'))!.visible).toBe(false)
  })

  test("Earth's disc is Contact, the satellites around it are Stack (FR-013)", async ({ page }) => {
    test.slow() // many frames stepped under software WebGL
    await flyPaused(page)
    await landAt(page, '/contact')
    await page.keyboard.press('Escape')
    await expectAirborne(page, '/contact')
    await pointAt(page, '/contact')
    const ring = (await reticle(page).boundingBox())!
    const [x, y] = [ring.x + ring.width / 2, ring.y + ring.height / 2]
    // Its own size (its box also counts the line's width) is the disc's plus `reticlePad`.
    const transform = await page.locator('.reticle-svg > g').last().getAttribute('transform')
    const size = Number(/scale\(([\d.]+)/.exec(transform!)![1]) * 100
    const disc = (size - motion.pointing.reticlePad) / 2
    await page.mouse.move(x, y)
    await page.clock.runFor(100)
    await expect(flightHud(page)).toHaveAttribute('data-hover', '/contact')
    // The satellites circle at nearly twice Earth's size.
    await page.mouse.move(x - disc * 1.6, y)
    await page.clock.runFor(100)
    await expect(flightHud(page)).toHaveAttribute('data-hover', '/stack')
    await expect(label(page)).toContainText('satellites around Earth')
  })

  test('the pointer can go onto the label; Esc puts it away until something else is pointed at', async ({
    page,
  }) => {
    test.slow() // many frames stepped under software WebGL
    await flyPaused(page)
    await foldAutopilot(page)
    await pointAt(page, '/contact')
    const card = (await label(page).boundingBox())!
    const line = (await reticle(page).boundingBox())!
    const x = line.x + line.width / 2
    // Up the leader line, then onto the label.
    for (const y of [(card.y + card.height + line.y) / 2, card.y + card.height / 2]) {
      await page.mouse.move(x, y)
      await page.clock.runFor(100)
      await expect(flightHud(page)).toHaveAttribute('data-hover', '/contact')
    }
    await page.mouse.move(x, line.y + line.height / 2)
    await page.keyboard.press('Escape')
    await page.clock.runFor(100)
    await expect(label(page)).toHaveCount(0)
    await expect(flightHud(page)).not.toHaveAttribute('data-hover')
    const { width, height } = page.viewportSize()!
    await page.mouse.move(width * 0.15, height * 0.7)
    await page.clock.runFor(100)
    await pointAt(page, '/contact')
    await expect(label(page)).toBeVisible()
  })

  test('nothing is pointed at on the way somewhere or while landed; a click goes', async ({
    page,
  }) => {
    test.slow()
    await flyPaused(page)
    await foldAutopilot(page)
    await pointAt(page, '/contact')
    await goByPressing(page, '/contact', null)
    await page.clock.runFor(100)
    await expect(flightHud(page)).not.toHaveAttribute('data-hover')
    await expectLanded(page, '/contact')
    await expect(label(page)).toHaveCount(0)
  })

  test.describe('in January', () => {
    test.use({ testDate: null }) // flyPaused sets the date

    test('near the black hole the reticle stretches toward it (FR-016)', async ({ page }) => {
      // In December the sun really stands in front of the galaxy's centre, seen from Earth.
      await flyPaused(page, { date: Date.UTC(2027, 0, 14, 12) })
      await foldAutopilot(page)
      await nextCamera(page)
      await nextCamera(page)
      await pointAt(page, '/dev/null')
      await expect(label(page)).toContainText('black hole · far beyond the system')
      const ring = (await reticle(page).boundingBox())!
      // From below: the label is above.
      await page.mouse.move(ring.x + ring.width / 2, ring.y + ring.height + 45)
      await page.clock.runFor(100)
      await expect(flightHud(page)).not.toHaveAttribute('data-hover')
      await expect(label(page)).toHaveCount(0)
      const free = (await reticle(page).boundingBox())!
      expect(free.height).toBeGreaterThan(free.width * 1.3)
    })
  })

  test('reduced motion: it simply appears', async ({ page, three }) => {
    await flyPaused(page, { reduce: true })
    await foldAutopilot(page)
    await pointAt(page, '/contact')
    await expect(label(page)).toBeVisible()
    expect((await three.transform('body:earth'))!.scale).toBeCloseTo(1, 5)
    await expect(reticle(page)).toHaveCSS('animation-name', 'none')
    await expect(label(page).locator('.place-label-card')).toHaveCSS('animation-name', 'none')
  })
})

test.describe('with a finger', () => {
  test.skip(({ isMobile }) => !isMobile, 'two taps are for touch')

  test('the first tap says what it is, the second goes there (FR-015)', async ({ page, touch }) => {
    test.slow()
    await flyPaused(page)
    await foldAutopilot(page)
    await touch.tap(await labelCentre(page, '/contact'))
    await page.clock.runFor(50)
    await expect(flightHud(page)).toHaveAttribute('data-hover', '/contact')
    await expect(flightHud(page)).not.toHaveAttribute('data-target')
    await expect(label(page)).toContainText('Contact')
    await expect(label(page)).toContainText('Tap again to go')
    await expectOnScreen(page, '/contact')
    // On the label itself, where it says so.
    const card = (await label(page).boundingBox())!
    await touch.tap({ x: card.x + card.width / 2, y: card.y + card.height / 2 })
    await expect(flightHud(page)).toHaveAttribute('data-target', '/contact')
    await expectLanded(page, '/contact')
    await expect(flightHud(page)).not.toHaveAttribute('data-hover')
  })

  test('a tap elsewhere or steering clears it', async ({ page, touch }) => {
    await flyPaused(page)
    await foldAutopilot(page)
    const { width, height } = page.viewportSize()!
    const empty = { x: width * 0.15, y: height * 0.7 }
    for (const clear of [
      () => touch.tap(empty),
      async () => {
        await touch.start([await knob(page, 0, -1)])
        await page.clock.runFor(300)
        await touch.end()
      },
    ]) {
      await touch.tap(await labelCentre(page, '/contact'))
      await page.clock.runFor(50)
      await expect(flightHud(page)).toHaveAttribute('data-hover', '/contact')
      await clear()
      await page.clock.runFor(50)
      await expect(flightHud(page)).not.toHaveAttribute('data-hover')
      await expect(flightHud(page)).not.toHaveAttribute('data-target')
    }
  })
})
