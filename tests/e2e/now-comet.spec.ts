import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { nowItems, nowUpdatedAt } from '../../content/index.ts'
import { freeArea } from '../../src/universe/logic/free-area.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import type { ThreeReader } from './support/three-hook.ts'
import { expectAirborne, expectLanded, flyPaused, landAt } from './support/flight.ts'
import { useWideFonts } from './support/fonts.ts'
import { expect, test } from './support/universe.ts'

// Feature 007, US1 (quickstart 2, 3, 5, 8). The comet's turn around the sun comes 11.6 minutes into a
// visit: tests/unit/landing.test.ts follows the whole path.

/** Where the rock and the trail's end are on screen, in CSS px. */
async function cometOnScreen(page: Page, three: ThreeReader) {
  const { width, height } = page.viewportSize()!
  const { at, along, values } = (await three.seen('comet-tail'))!
  const scale = height / 2 / Math.tan((motion.cameras.fov * Math.PI) / 360)
  const px = (long: number) => {
    const deep = -(at.z + along.z * long)
    return {
      deep,
      x: width / 2 + ((at.x + along.x * long) / deep) * scale,
      y: height / 2 - ((at.y + along.y * long) / deep) * scale,
    }
  }
  return { rock: px(0), end: px(values.length!), free: freeArea(width, height) }
}

/** The bar's buttons end above the free part of the screen. */
async function expectBarAbove(page: Page) {
  const { width, height } = page.viewportSize()!
  const bottoms = await page
    .locator('.flight-bar button')
    .evaluateAll((all) => all.map((button) => button.getBoundingClientRect().bottom))
  expect(Math.max(...bottoms)).toBeLessThanOrEqual(freeArea(width, height).top)
  expect(new Set(bottoms.map(Math.round)).size).toBe(1)
}

async function expectWhole(page: Page, three: ThreeReader) {
  const { rock, end, free } = await cometOnScreen(page, three)
  for (const [what, { x, y, deep }] of Object.entries({ rock, end })) {
    expect(deep, what).toBeGreaterThan(0)
    expect(x, what).toBeGreaterThan(free.left)
    expect(x, what).toBeLessThan(free.right)
    expect(y, what).toBeGreaterThan(free.top)
    expect(y, what).toBeLessThan(free.bottom)
  }
  // From ahead: the trail goes away behind the rock.
  expect(end.deep).toBeGreaterThan(rock.deep)
}

test('the autopilot lands ahead of the comet, all of it beside the card; Take off flies on', async ({
  page,
  three,
}) => {
  test.slow() // many frames stepped under software WebGL
  await flyPaused(page)
  await landAt(page, '/now')
  await page.clock.runFor(500)
  await expectWhole(page, three)

  // The card and the bar stay off it, whatever their real size.
  const card = (await page.locator('.land-card').boundingBox())!
  const { rock, end } = await cometOnScreen(page, three)
  for (const { x, y } of [rock, end])
    expect(x > card.x && x < card.x + card.width && y > card.y && y < card.y + card.height).toBe(
      false,
    )

  await expectBarAbove(page)

  // It moves: the rock tumbles and the trail with it.
  const before = (await three.seen('comet-tail'))!.values
  const turn = (await three.transform('comet-rock'))!.along
  await page.clock.runFor(1000)
  expect((await three.seen('comet-tail'))!.values.bulge).not.toBe(before.bulge)
  expect((await three.transform('comet-rock'))!.along).not.toEqual(turn)

  await page.getByRole('button', { name: 'Take off' }).click()
  await expectAirborne(page, '/now')
})

test('turned on its side, the whole comet is in view again', async ({ page, three }) => {
  test.slow()
  await flyPaused(page)
  await landAt(page, '/now')
  const { width, height } = page.viewportSize()!
  await page.setViewportSize({ width: height, height: width })
  // The canvas, then the scene, then a frame: each a little later.
  await expect(async () => {
    await page.clock.runFor(100)
    const box = await page.locator('canvas[data-engine]').boundingBox()
    expect(Math.round(box!.width)).toBe(height)
    await expectWhole(page, three)
  }).toPass({ timeout: 30_000 })
})

test.describe('by a shared link', () => {
  test.use({ patient: true })

  // US2 (quickstart 10). The terminal's text is compared in tests/component/terminal-text.test.tsx.
  test('the card says how fresh it is and what is in progress, as the page does', async ({
    page,
  }) => {
    test.slow()
    await page.goto('/now')
    const words = (root: string) =>
      page
        .locator(`${root} .card .card`)
        .or(page.locator(`${root} .card-stack > .card`))
        .allInnerTexts()
    const onPage = await words('main')
    expect(onPage).toHaveLength(nowItems.length)
    await expect(page.locator('main .page-lead')).toContainText(`Updated ${nowUpdatedAt}`)
    await expect(page.locator('.flight-hud')).toHaveAttribute('data-journey', 'landed', {
      timeout: 60_000,
    })
    const card = page.locator('.land-card')
    await expect(card).not.toHaveAttribute('data-opening')
    await expect(card.locator('.kicker').first()).toHaveText(
      `Comet · now · updated ${nowUpdatedAt}`,
    )
    expect(await words('.land-card')).toEqual(onPage)
    const { violations } = await new AxeBuilder({ page }).include('.land-card').analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
  })

  test('arriving by its address, on the narrowest phone too: "Start" in one line, the bar in one row', async ({
    page,
  }) => {
    test.slow()
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('/now')
    await expect(page.locator('.flight-hud')).toHaveAttribute('data-journey', 'landed', {
      timeout: 60_000,
    })
    const start = page.locator('.flight-home-start')
    await expect(start).toBeVisible()
    const lines = await start.evaluate(
      (name) => name.getBoundingClientRect().height / parseFloat(getComputedStyle(name).fontSize),
    )
    expect(lines).toBeLessThan(2)
    await expectBarAbove(page)
    await useWideFonts(page)
    await expectBarAbove(page)
  })
})

test('reduced motion: a cut to a still picture', async ({ page, three }) => {
  test.slow()
  await flyPaused(page, { reduce: true })
  await landAt(page, '/now')
  await expectLanded(page, '/now')
  await page.clock.runFor(500)
  await expectWhole(page, three)
  const still = async () => {
    const { stretch, bulge, moving } = (await three.seen('comet-tail'))!.values
    const { along } = (await three.transform('comet-rock'))!
    return { stretch, bulge, moving, along }
  }
  const first = await still()
  expect(first.moving).toBe(0)
  await page.clock.runFor(5000)
  expect(await still()).toEqual(first)
})
