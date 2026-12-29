import type { Page } from '@playwright/test'
import { unpackStars } from '../../../src/sky/star-list.ts'
import { STAR_COUNT, STARS } from '../../../src/sky/data/stars.ts'
import { fromStars, onEquator, turned } from '../../../src/sky/horizon.ts'
import { placeOfZone } from '../../../src/sky/place.ts'
import { createLens } from '../../../src/universe/sky/lens.ts'
import { frontOf } from '../../../src/universe/sky/view.ts'
import { pauseClock } from './flight.ts'
import { expect, settled, waitForUniverse } from './universe.ts'

/** A clear winter night in Madrid: 22:00 there. */
export const NIGHT = Date.parse('2027-01-20T21:00:00Z')

export const layer = (page: Page) => page.locator('.universe-layer')
export const sign = (page: Page) => page.locator('.sky-sign')
export const skyHud = (page: Page) => page.locator('.sky-hud')
export const skyArea = (page: Page) => page.locator('#sky-area')
export const announcer = (page: Page) => page.locator('#announcer')

export async function openHill(page: Page): Promise<void> {
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(sign(page)).toBeVisible()
  // The scene and the hero have faded in.
  await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
  await settled(page)
}

/** The sky has arrived, by the turn or by a print-in. */
export async function expectSky(page: Page): Promise<void> {
  await expect(skyHud(page)).toHaveAttribute('data-journey', 'sky', { timeout: 60_000 })
  await expect(page).toHaveURL(/\/sky$/)
  await expect(skyArea(page)).toBeFocused()
}

/** Back on the hill, with the focus where the way in is. */
export async function expectHill(page: Page): Promise<void> {
  await expect(layer(page)).toHaveAttribute('data-journey', 'hero', { timeout: 30_000 })
  await expect(page).toHaveURL(/\/$/)
  await expect(sign(page)).toBeFocused()
}

/** Pressed from the keyboard: the mouse stays out of the picture, so nothing tilts it. */
export async function goIn(page: Page): Promise<void> {
  await sign(page).press('Enter')
  await expectSky(page)
}

/** Pressed, and stopped in the middle of the turn, however slow the machine: `page.clock.resume()` goes on. */
export async function turnHalfway(page: Page): Promise<void> {
  await pauseClock(page)
  await sign(page).press('Enter')
  await expect(layer(page)).toHaveAttribute('data-journey', 'turning', { timeout: 30_000 })
  await page.clock.runFor(500)
  await expect(layer(page)).toHaveAttribute('data-journey', 'turning')
}

/** Paths of the sky's own files that arrive from now on, found by their markers. */
export function recordSkyFiles(page: Page): string[] {
  const found: string[] = []
  page.on('response', (response) => {
    const { pathname } = new URL(response.url())
    if (!pathname.endsWith('.js')) return
    response.text().then(
      (code) => /sp:sky-(screen|stars|tonight)/.test(code) && found.push(pathname),
      () => {},
    )
  })
  return found
}

/**
 * Where the brightest stars of this moment stand in the opening view, or after looking around from it,
 * away from the controls. `chart` gives one spot of the star chart instead.
 */
export function brightStars(
  page: Page,
  zone: string,
  time: number,
  count: number,
  { turn = 0, up = 0 }: { turn?: number; up?: number } = {},
  chart?: [number, number],
) {
  const { width, height } = page.viewportSize()!
  const place = placeOfZone(zone)
  const lens = createLens()
  lens.size({ width, height, layout: width < 768 ? 'phone' : 'laptop' })
  lens.aim(frontOf(place.lat) + turn, up)
  const { directions } = unpackStars(STARS, STAR_COUNT)
  const from = chart ? onEquator(...chart) : directions
  const sky = fromStars(time, place)
  const stars: { x: number; y: number }[] = []
  for (let i = 0; i < from.length / 3 && stars.length < count; i++) {
    const here = turned(sky, from[i * 3]!, from[i * 3 + 1]!, from[i * 3 + 2]!)
    const at = { x: 0, y: 0 }
    if (here[2] <= 0.1 || !lens.project(...here, at)) continue
    if (at.x > 8 && at.x < width - 8 && at.y > 8 && at.y < height * 0.6) stars.push(at)
  }
  return stars
}

/** How much light the sky's canvas has within `reach` px of each point, 0 to 255. */
export function lightAt(page: Page, points: { x: number; y: number }[], reach: number) {
  return page.locator('.universe-sky').evaluate(
    (element, { points, reach }) => {
      const canvas = element as HTMLCanvasElement
      const g = canvas.getContext('2d')!
      const dpr = canvas.width / canvas.getBoundingClientRect().width
      return points.map(({ x, y }) => {
        const size = Math.ceil(reach * 2 * dpr)
        const corner = (v: number) => Math.round((v - reach) * dpr)
        const { data } = g.getImageData(corner(x), corner(y), size, size)
        let most = 0
        for (let i = 0; i < data.length; i += 4)
          most = Math.max(most, (data[i + 1]! * data[i + 3]!) / 255)
        return most
      })
    },
    { points, reach },
  )
}
