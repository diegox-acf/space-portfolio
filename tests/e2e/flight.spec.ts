import { expect, flightHud, test } from './support/universe.ts'
import { flyPaused, foldAutopilot } from './support/flight.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// US3: flying by hand (FR-013 to FR-019, FR-036, D-074, D-079; contracts/controls.md).
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z)

test('keys: A turns, W thrusts, Shift boosts; nothing without focus', async ({
  page,
  three,
  isMobile,
}) => {
  test.skip(isMobile, 'keyboard on a laptop')
  await flyPaused(page)
  await foldAutopilot(page)
  const start = (await three.transform('ship'))!
  // Turn away from the sun (the ship starts facing it).
  await page.keyboard.down('a')
  await page.clock.runFor(2300)
  await page.keyboard.up('a')
  const turned = (await three.transform('ship'))!
  expect(Math.abs(turned.heading)).toBeGreaterThan(2.4)
  await page.keyboard.down('w')
  await page.clock.runFor(1500)
  const ahead = (await three.transform('ship'))!
  expect(dist(ahead, start)).toBeGreaterThan(5)
  expect(ahead.z).toBeGreaterThan(start.z)
  await page.clock.runFor(500)
  const a = (await three.transform('ship'))!
  await page.clock.runFor(500)
  const b = (await three.transform('ship'))!
  await page.keyboard.down('Shift')
  await page.clock.runFor(500)
  const c = (await three.transform('ship'))!
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  expect(dist(b, c)).toBeGreaterThan(dist(a, b) * 1.2)
  // Without focus on the flight area, the keys do nothing.
  await page.clock.runFor(4000)
  await page.getByRole('button', { name: 'Observatory' }).focus()
  // The coasting ship may drift a little on its own; D would turn it by over half a radian.
  const h0 = (await three.transform('ship'))!.heading
  await page.clock.runFor(500)
  const h1 = (await three.transform('ship'))!.heading
  await page.keyboard.down('d')
  await page.clock.runFor(500)
  await page.keyboard.up('d')
  const h2 = (await three.transform('ship'))!.heading
  expect(Math.abs(h2 - h1 - (h1 - h0))).toBeLessThan(0.2)
})

test('holding the sky steers toward the point (a mouse after 180 ms, a finger at once)', async ({
  page,
  three,
  isMobile,
  touch,
}) => {
  await flyPaused(page)
  await foldAutopilot(page)
  const size = page.viewportSize()!
  const point = { x: size.width * 0.85, y: size.height * 0.5 }
  const before = (await three.transform('ship'))!
  if (isMobile) await touch.start([point])
  else {
    await page.mouse.move(point.x, point.y)
    await page.mouse.down()
  }
  await page.clock.runFor(1500)
  const during = (await three.transform('ship'))!
  if (isMobile) await touch.end()
  else await page.mouse.up()
  expect(dist(during, before)).toBeGreaterThan(2)
  expect(Math.abs(during.heading - before.heading)).toBeGreaterThan(0.2)
})

test('phone: a second finger on Boost speeds the steering finger up', async ({
  page,
  three,
  isMobile,
  touch,
}) => {
  test.skip(!isMobile, 'the Boost button is the phone control')
  await flyPaused(page)
  await foldAutopilot(page)
  const size = page.viewportSize()!
  const boost = (await page.getByRole('button', { name: 'Boost' }).boundingBox())!
  const steer = { x: size.width * 0.5, y: size.height * 0.9 }
  const finger = { x: boost.x + boost.width / 2, y: boost.y + boost.height / 2, id: 1 }
  await touch.start([{ ...steer, id: 0 }])
  await page.clock.runFor(2000)
  const a = (await three.transform('ship'))!
  await page.clock.runFor(400)
  const b = (await three.transform('ship'))!
  await touch.start([{ ...steer, id: 0 }, finger])
  await expect(page.getByRole('button', { name: 'Boost' })).toHaveAttribute('aria-pressed', 'true')
  await page.clock.runFor(400)
  const c = (await three.transform('ship'))!
  await touch.end()
  expect(dist(b, c)).toBeGreaterThan(dist(a, b))
})

test('the soft edge turns the ship back, and it never ends inside the sun', async ({
  page,
  three,
  isMobile,
}) => {
  test.skip(isMobile, 'keyboard on a laptop')
  await flyPaused(page)
  await foldAutopilot(page)
  // Straight at the sun first: it slides around it instead of passing through.
  await page.keyboard.down('w')
  await page.clock.runFor(2500)
  expect(
    Math.hypot((await three.transform('ship'))!.x, (await three.transform('ship'))!.z),
  ).toBeGreaterThan(2)
  await page.keyboard.down('Shift')
  await page.clock.runFor(12_000)
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  const far = (await three.transform('ship'))!
  expect(Math.hypot(far.x, far.z)).toBeLessThanOrEqual(70.01)
})

test('a hidden tab coming back moves the ship less than one full step (FR-036)', async ({
  page,
  three,
  isMobile,
}) => {
  test.skip(isMobile, 'keyboard on a laptop')
  await flyPaused(page)
  await foldAutopilot(page)
  await page.keyboard.down('a')
  await page.clock.runFor(2300)
  await page.keyboard.up('a')
  await page.keyboard.down('w')
  await page.clock.runFor(1500)
  const before = (await three.transform('ship'))!
  // One 10 s gap, as a hidden tab gives (rAF stops), then a frame.
  await page.clock.fastForward(10_000)
  await page.clock.runFor(20)
  await page.keyboard.up('w')
  const after = (await three.transform('ship'))!
  expect(dist(before, after)).toBeLessThan(motion.flight.boostMax * motion.flight.maxStep * 2)
})

test('resizing keeps the ship where it was, and the labels follow', async ({
  page,
  three,
  isMobile,
}) => {
  test.skip(isMobile, 'a laptop window resized to phone width')
  await flyPaused(page)
  await foldAutopilot(page)
  const before = (await three.transform('ship'))!
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.runFor(100)
  const after = (await three.transform('ship'))!
  expect(dist(before, after)).toBeLessThan(0.01)
  const label = page.locator('.flight-label[data-near]')
  await expect(label).toBeVisible()
  const box = (await label.boundingBox())!
  expect(box.x + box.width).toBeGreaterThan(0)
  expect(box.x).toBeLessThan(390)
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying')
})

test('chase view: holding near the top of the screen (above the horizon) flies ahead', async ({
  page,
  three,
  isMobile,
}) => {
  test.skip(isMobile, 'a mouse hold on a laptop')
  await flyPaused(page)
  await foldAutopilot(page)
  // High chase → top-down → chase.
  await page.keyboard.press('c')
  await page.keyboard.press('c')
  await expect(flightHud(page)).toHaveAttribute('data-camera', 'chase')
  await page.clock.runFor(1500)
  const before = (await three.transform('ship'))!
  const size = page.viewportSize()!
  await page.mouse.move(size.width / 2, size.height * 0.12)
  await page.mouse.down()
  await page.clock.runFor(1500)
  await page.mouse.up()
  const after = (await three.transform('ship'))!
  expect(dist(before, after)).toBeGreaterThan(3)
})
