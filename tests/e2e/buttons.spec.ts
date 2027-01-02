import type { Locator, Page } from '@playwright/test'
import { palette } from '../../tokens/generated/tokens.ts'
import { docked, waitForCursor } from './support/cursor.ts'
import { rememberPlain } from './support/plain.ts'
import { expectSky, goIn, openHill } from './support/sky.ts'
import { expect, flyIn, test } from './support/universe.ts'

// Pointing at a button, and the keyboard's focus (D-167 to D-169; space-polish-study.html S1, F2, W2).

/** Where the middle of a button's star is at `share` of its way round, from the middle of the button. */
async function starAt(page: Page, face: Locator, share: number) {
  await face.evaluate((element, at) => {
    // The star's own two: the ink goes on sliding.
    for (const animation of element.getAnimations({ subtree: true })) {
      if (!(animation instanceof CSSAnimation)) continue
      animation.pause()
      animation.currentTime = at * Number(animation.effect!.getComputedTiming().duration)
    }
  }, share)
  const id = `star-${Math.round(share * 100)}`
  await face.evaluate((element, mark) => element.setAttribute('data-star', mark), id)
  const session = await page.context().newCDPSession(page)
  const { root } = await session.send('DOM.getDocument')
  const { nodeId } = await session.send('DOM.querySelector', {
    nodeId: root.nodeId,
    selector: `[data-star="${id}"]`,
  })
  const { node } = await session.send('DOM.describeNode', { nodeId })
  const star = node.pseudoElements!.find((pseudo) => pseudo.pseudoType === 'after')!
  const { quads } = await session.send('DOM.getContentQuads', { backendNodeId: star.backendNodeId })
  await session.detach()
  const [x1, y1, , , x2, y2] = quads[0]!
  const box = (await face.boundingBox())!
  return {
    x: (x1! + x2!) / 2 - box.x - box.width / 2,
    y: (y1! + y2!) / 2 - box.y - box.height / 2,
    width: box.width,
    height: box.height,
  }
}

/** The star goes all the way round: past every side, and never over the words. */
async function expectRound(page: Page, button: Locator, face = button) {
  await button.hover()
  const shares = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875]
  const spots = []
  for (const share of shares) spots.push(await starAt(page, face, share))
  const { width, height } = spots[0]!
  const [xs, ys] = [spots.map(({ x }) => x), spots.map(({ y }) => y)]
  expect(Math.min(...ys)).toBeLessThan(-height / 2)
  expect(Math.max(...ys)).toBeGreaterThan(height / 2)
  expect(Math.min(...xs)).toBeLessThan(-width / 4)
  expect(Math.max(...xs)).toBeGreaterThan(width / 4)
  // Outside the pill: further from its middle line than half its height.
  const middle = (width - height) / 2
  for (const { x, y } of spots)
    expect(Math.hypot(Math.max(Math.abs(x) - middle, 0), y)).toBeGreaterThan(height / 2)
}

const rgb = (hex: string) =>
  `rgb(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`
const style = (target: Locator, name: string, pseudo?: string) =>
  target.evaluate(
    (element, [property, part]) => getComputedStyle(element, part).getPropertyValue(property!),
    [name, pseudo] as const,
  )

test.describe('pointing at a button', () => {
  test.skip(({ isMobile }) => isMobile, 'a phone has no pointer')

  test('the star goes round it while the next ink slides in (D-167, D-170)', async ({ page }) => {
    await rememberPlain(page)
    await page.goto('/projects/project-1')
    const button = page.locator('.btn-primary')
    const face = button.locator('.btn-face')
    expect(await style(face, 'opacity', '::after')).toBe('0')
    await expectRound(page, button, face)
    expect(await style(face, 'opacity', '::after')).toBe('1')
    await expect(face).toHaveCSS('transform', 'none')
    await expect(face).toHaveCSS('background-size', '100% 100%')
    await page.mouse.move(5, 5)
    await expect(face).toHaveCSS('background-size', '0px 100%')
  })

  test('with reduced motion the star shows and stands still', async ({ page }) => {
    await rememberPlain(page)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/projects/project-1')
    await page.locator('.btn-primary').hover()
    const face = page.locator('.btn-primary .btn-face')
    await expect.poll(() => style(face, 'opacity', '::after')).toBe('1')
    expect(await style(face, 'animation-name', '::after')).toBe('none')
  })

  test('over the landing page: Launch, the round button, and the ring at the observatory (D-169)', async ({
    page,
  }) => {
    test.slow()
    await openHill(page)
    await waitForCursor(page)
    await expectRound(page, page.locator('.launch'), page.locator('.launch .btn-face'))
    const speaker = page.locator('.mute-button')
    await expectRound(page, speaker)
    // Cream ink on navy, so what is drawn on it turns dark.
    await expect(speaker).toHaveCSS('background-size', '100% 100%')
    await expect(speaker).toHaveCSS('color', rgb(palette.ink))
    await page.mouse.move(300, 60)
    await expect.poll(() => docked(page)).toBe(false)
    await page.locator('.sky-dome').hover()
    await expect.poll(() => docked(page)).toBe(true)
  })
})

test.describe('the keyboard in the whole screen (D-168)', () => {
  test.slow()
  /** Four corner marks inside the window, and no frame around it. */
  const expectCorners = async (page: Page, area: Locator) => {
    await page.keyboard.press('Shift')
    await area.focus()
    expect(await style(area, 'background-image', '::after')).toContain('conic-gradient')
    expect(await style(area, 'outline-color')).toBe('rgba(0, 0, 0, 0)')
    // With forced colours the marks are dropped, so the line is there: inside, where it can be seen.
    await page.emulateMedia({ forcedColors: 'active' })
    expect(await style(area, 'outline-color')).not.toBe('rgba(0, 0, 0, 0)')
    expect(parseFloat(await style(area, 'outline-offset'))).toBeLessThan(0)
  }

  test('in flight', async ({ page, isMobile }) => {
    await page.goto('/')
    await flyIn(page)
    if (!isMobile) await expectRound(page, page.locator('.flight-tools .flight-tool').first())
    await expectCorners(page, page.locator('#flight-area'))
  })

  test('in the sky, where the look buttons keep their line too', async ({ page }) => {
    await openHill(page)
    await goIn(page)
    await expectSky(page)
    await expectCorners(page, page.locator('#sky-area'))
    const look = page.getByRole('button', { name: 'Look left' })
    await look.focus()
    // The pill around them cuts off what lies outside.
    expect(parseFloat(await style(look, 'outline-offset'))).toBeLessThan(0)
  })
})
