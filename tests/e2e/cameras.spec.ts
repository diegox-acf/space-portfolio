import { expect, flightHud, flyIn, test, waitForUniverse } from './support/universe.ts'
import { flyPaused, foldAutopilot } from './support/flight.ts'

// US3: the three cameras (D-073, FR-016, SC-004, SC-007; contracts/controls.md › Camera views).

test('C and the button go top-down → chase → high chase, each announced', async ({
  page,
  isMobile,
}) => {
  await flyPaused(page)
  await foldAutopilot(page)
  // A first visit starts in high chase.
  await expect(flightHud(page)).toHaveAttribute('data-camera', 'high')
  const camera = page.getByRole('button', { name: /^Camera: / })
  await expect(camera).toHaveAccessibleName('Camera: high chase. Change view')
  if (isMobile) await camera.click()
  else await page.keyboard.press('c')
  await expect(flightHud(page)).toHaveAttribute('data-camera', 'top')
  await page.clock.runFor(150)
  await expect(page.locator('#announcer')).toHaveText('Camera: top-down.')
  await expect(page.locator('.camera-note')).toHaveText('Camera: top-down')
  await camera.click()
  await expect(flightHud(page)).toHaveAttribute('data-camera', 'chase')
  await page.clock.runFor(150)
  await expect(page.locator('#announcer')).toHaveText('Camera: chase.')
  await camera.click()
  await expect(flightHud(page)).toHaveAttribute('data-camera', 'high')
})

test('the last view is used after a reload and a new launch (SC-007)', async ({ page }) => {
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await flyIn(page)
  await page.getByRole('button', { name: /^Camera: / }).click()
  await expect(flightHud(page)).toHaveAttribute('data-camera', 'top')
  expect(await page.evaluate(() => localStorage.getItem('sp:camera'))).toBe('top')
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await flyIn(page)
  await expect(flightHud(page)).toHaveAttribute('data-camera', 'top')
})

test('reduced motion: the switch is a cut, still announced', async ({ page }) => {
  await flyPaused(page, { reduce: true })
  await foldAutopilot(page)
  await page.getByRole('button', { name: /^Camera: / }).click()
  await expect(flightHud(page)).toHaveAttribute('data-camera', 'top')
  await page.clock.runFor(150)
  await expect(page.locator('#announcer')).toHaveText('Camera: top-down.')
})

test('top-down at full boost stays under 100 draw calls and 150k triangles (SC-004)', async ({
  page,
  three,
  isMobile,
}) => {
  await flyPaused(page)
  await foldAutopilot(page)
  await page.getByRole('button', { name: /^Camera: / }).click()
  await expect(flightHud(page)).toHaveAttribute('data-camera', 'top')
  if (!isMobile) {
    await page.keyboard.down('w')
    await page.keyboard.down('Shift')
  }
  await page.clock.runFor(2000)
  const info = await three.render()
  if (!isMobile) {
    await page.keyboard.up('Shift')
    await page.keyboard.up('w')
  }
  expect(info.calls).toBeGreaterThan(0)
  expect(info.calls).toBeLessThan(100)
  expect(info.triangles).toBeLessThan(150_000)
})
