import type { Locator, Page } from '@playwright/test'
import { expect } from './universe.ts'

// Shared by the ship cursor's specs (feature 008): what stands for the mouse, and where its nose is.

export type Look = 'system' | 'rocket' | 'mark' | 'none'

/** The one attribute that hides the system pointer and shows the drawing (contracts/pointer.md). */
export const lookNow = (page: Page): Promise<Look> =>
  page.evaluate(() => (document.documentElement.dataset.cursor ?? 'system') as Look)
export const expectLook = (page: Page, look: Look) => expect.poll(() => lookNow(page)).toBe(look)

export const docked = (page: Page) =>
  page.evaluate(() => document.querySelector('.ship-cursor')?.hasAttribute('data-dock') ?? false)

/** Its code has arrived and listens. */
export const waitForCursor = (page: Page) =>
  page.waitForSelector('.ship-cursor', { state: 'attached', timeout: 15_000 })

/** The drawn nose, in client px: an empty box at the rocket's 0, 0, through every transform. */
export const nose = (page: Page) =>
  page.evaluate(() => {
    const { x, y } = document.querySelector('.cursor-ship')!.getBoundingClientRect()
    return { x, y }
  })
/** The rocket's angle in degrees, 0 pointing right. */
export const angle = (page: Page) =>
  page.evaluate(() => {
    const { a, b } = new DOMMatrix(
      getComputedStyle(document.querySelector('.cursor-ship')!).transform,
    )
    return (Math.atan2(b, a) * 180) / Math.PI
  })
/** How many dots of the trail show. */
export const trail = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll<SVGElement>('.cursor-dot')].filter(
        (dot) => Number(dot.style.opacity) > 0,
      ).length,
  )
/** How many stamps are still growing. */
export const stamps = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll('.cursor-stamp')].filter((s) => s.getAnimations().length > 0)
        .length,
  )

/**
 * The rocket at rest at `at` is drawn on top of everything: without its layer the picture is another
 * one. What is under it has to be still first, or any two pictures would differ.
 */
export async function expectOnTop(page: Page, at: { x: number; y: number }) {
  const shot = () => page.screenshot({ clip: { x: at.x - 5, y: at.y - 5, width: 45, height: 45 } })
  let last = await shot()
  await expect
    .poll(async () => {
      const before = last
      last = await shot()
      return before.equals(last)
    })
    .toBe(true)
  const layer = page.locator('.ship-cursor')
  await layer.evaluate((element: HTMLElement) => (element.style.visibility = 'hidden'))
  expect(last.equals(await shot())).toBe(false)
  await layer.evaluate((element: HTMLElement) => (element.style.visibility = ''))
}

/**
 * Points at every control inside `root` that a mouse can reach, and returns the names of those the
 * rocket doesn't dock on (SC-003).
 */
export async function undocked(
  page: Page,
  root: Locator,
): Promise<{ seen: number; missed: string[] }> {
  const controls = root.locator(
    'a[href],button:not(:disabled),summary,label,[role=menuitem],[role=tab]',
  )
  const missed: string[] = []
  let seen = 0
  for (const control of await controls.all()) {
    const at = await control.evaluate((element) => {
      element.scrollIntoView({ block: 'center', behavior: 'instant' })
      // The first line of a link that wraps: the middle of its whole box can be empty.
      const box = element.getClientRects()[0]
      if (!box || box.width < 2 || box.height < 2) return null
      const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
      const top = document.elementFromPoint(point.x, point.y)
      const text = top?.closest('input:not([type=checkbox]),textarea')
      return top && element.contains(top) && !text ? point : null
    })
    if (!at) continue
    seen++
    await page.mouse.move(at.x, at.y)
    if (!(await docked(page))) missed.push((await control.textContent())?.trim() ?? '?')
  }
  return { seen, missed }
}
