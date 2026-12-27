import type { Page } from '@playwright/test'
import { WAY_OUT } from '../../src/universe/logic/area.ts'
import { expectAirborne, flyPaused, landAt, stepUntilAttr } from './support/flight.ts'
import { lastBlock, open, run } from './support/terminal.ts'
import { expect, flightHud, test } from './support/universe.ts'

// Feature 006: what goes into the void from the terminal stays private (SC-004), and the texts of the
// flight beside the hole at 320 px, as at 400 % zoom (FR-025).
const VOID = '/dev/null'
const SECRET = 'my-monday-meeting-4712'

test('echo into the void: no request, no stored value, no address with the text (quickstart 18)', async ({
  page,
}) => {
  const seen: string[] = []
  page.on('request', (request) => seen.push(`${request.url()} ${request.postData() ?? ''}`))
  page.on('console', (message) => seen.push(message.text()))
  await page.goto('/about')
  await expect(page.locator('html')).toHaveAttribute('data-universe', /./, { timeout: 15_000 })
  await open(page)
  const steps = await page.evaluate(() => history.length)
  await run(page, `echo "${SECRET}" > /dev/null`)
  await expect(lastBlock(page)).toContainText('[ok] 0 bytes kept', { timeout: 8000 })
  expect(await page.evaluate(() => history.length)).toBe(steps)
  const kept = await page.evaluate(() =>
    [
      ...Object.entries(localStorage),
      ...Object.entries(sessionStorage),
      document.cookie,
      document.title,
      location.href,
      JSON.stringify(history.state),
    ].join('\n'),
  )
  for (const text of [...seen, kept]) expect(text).not.toContain(SECRET)
})

/** All of it inside the window, and nothing cut off. */
async function fits(page: Page, selector: string) {
  const { left, right, over } = await page.locator(selector).evaluate((element) => {
    const box = element.getBoundingClientRect()
    return { left: box.left, right: box.right, over: element.scrollWidth - element.clientWidth }
  })
  expect(left, selector).toBeGreaterThanOrEqual(0)
  expect(right, selector).toBeLessThanOrEqual(page.viewportSize()!.width)
  expect(over, selector).toBeLessThanOrEqual(0)
}

test('at 320 px the prompts and the warning fit', async ({ page, three }) => {
  test.setTimeout(180_000)
  await flyPaused(page)
  await landAt(page, VOID)
  await page.keyboard.press('Escape')
  await expectAirborne(page, VOID)
  await page.setViewportSize({ width: 320, height: 640 })
  await page.clock.runFor(100)
  await fits(page, '.land-prompt')

  // Away from the hole, to the offer of the way home, and back into the trap.
  await page.locator('#flight-area').focus()
  const face = async (heading: () => number) => {
    for (let i = 0; i < 60; i++) {
      const off = heading() - (await three.transform('ship'))!.heading
      const turn = Math.atan2(Math.sin(off), Math.cos(off))
      if (Math.abs(turn) < 0.12) return
      const key = turn > 0 ? 'a' : 'd'
      await page.keyboard.down(key)
      await page.clock.runFor(Math.abs(turn) > 0.6 ? 200 : 50)
      await page.keyboard.up(key)
    }
    throw new Error('The ship never faced that way')
  }
  await face(() => WAY_OUT.void)
  await page.keyboard.down('w')
  const offer = page.locator('.land-prompt[data-offer="home"]')
  for (let i = 0; i < 80 && !(await offer.count()); i++) await page.clock.runFor(100)
  await page.keyboard.up('w')
  await expect(offer).toBeVisible()
  await fits(page, '.land-prompt')

  const { x, z } = (await three.transform('ship'))!
  await face(() => Math.atan2(x, z))
  await page.keyboard.down('w')
  await stepUntilAttr(page, 'data-falling', '')
  await page.keyboard.up('w')
  await expect(flightHud(page)).toHaveAttribute('data-falling', '')
  await fits(page, '.void-warning')
  // The way out stays in reach.
  const button = page.getByRole('button', { name: 'Autopilot', exact: true })
  const [warning, autopilot] = await Promise.all(
    [page.locator('.void-warning'), button].map((part) => part.boundingBox()),
  )
  expect(warning!.y).toBeGreaterThanOrEqual(autopilot!.y + autopilot!.height)
})
