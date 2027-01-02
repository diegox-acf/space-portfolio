import { knob } from './support/touch.ts'
import { expect, flightHud, test } from './support/universe.ts'
import { flyPaused, foldAutopilot } from './support/flight.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// US3: flying by hand (FR-013 to FR-019, FR-036, D-074, D-079; contracts/controls.md).
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z)
const fromSun = (a: { x: number; z: number }) => Math.hypot(a.x, a.z)
/** An angle difference folded into −π…π (headings wrap at ±π). */
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

test('keys: A turns, W thrusts, Shift boosts; nothing without focus', async ({
  page,
  three,
  isMobile,
}) => {
  test.skip(isMobile, 'keyboard on a laptop')
  test.slow() // about 11 s of frames stepped under software WebGL
  await flyPaused(page)
  await foldAutopilot(page)
  const start = (await three.transform('ship'))!
  // Without focus on the flight area, the keys do nothing: the ship sits still at the start.
  await page.getByRole('button', { name: 'Observatory' }).focus()
  await page.keyboard.down('d')
  await page.keyboard.down('w')
  await page.clock.runFor(500)
  await page.keyboard.up('w')
  await page.keyboard.up('d')
  const still = (await three.transform('ship'))!
  expect(Math.abs(turn(still.heading - start.heading))).toBeLessThan(1e-3)
  expect(dist(still, start)).toBeLessThan(1e-3)
  await page.locator('#flight-area').focus()
  // Turn away from the sun (the ship starts facing it).
  await page.keyboard.down('a')
  await page.clock.runFor(2300)
  await page.keyboard.up('a')
  const turned = (await three.transform('ship'))!
  expect(Math.abs(turn(turned.heading - start.heading))).toBeGreaterThan(2.4)
  await page.keyboard.down('w')
  await page.clock.runFor(1500)
  const ahead = (await three.transform('ship'))!
  expect(dist(ahead, start)).toBeGreaterThan(5)
  expect(fromSun(ahead)).toBeGreaterThan(fromSun(start))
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
})

test('holding the sky steers a mouse toward the point, after 180 ms; on a phone it does nothing (FL12)', async ({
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
  if (isMobile) {
    await touch.end()
    expect(dist(during, before)).toBeLessThan(0.1)
    await expect(flightHud(page)).not.toHaveAttribute('data-target')
    return
  }
  await page.mouse.up()
  expect(dist(during, before)).toBeGreaterThan(2)
  expect(Math.abs(turn(during.heading - before.heading))).toBeGreaterThan(0.2)
})

test('phone: a second finger on Boost speeds the joystick’s ship up (FL8)', async ({
  page,
  three,
  isMobile,
  touch,
}) => {
  test.skip(!isMobile, 'the Boost button is the phone control')
  await flyPaused(page)
  await foldAutopilot(page)
  // Turn away from the sun first, so the steering finger can fly straight out at full speed.
  await page.keyboard.down('a')
  await page.clock.runFor(2300)
  await page.keyboard.up('a')
  const boost = (await page.getByRole('button', { name: 'Boost' }).boundingBox())!
  // Straight ahead.
  const steer = await knob(page, 0, -1)
  const finger = { x: boost.x + boost.width / 2, y: boost.y + boost.height / 2, id: 1 }
  await touch.start([{ ...steer, id: 0 }])
  await page.clock.runFor(1500)
  const a = (await three.transform('ship'))!
  await page.clock.runFor(400)
  const b = (await three.transform('ship'))!
  await touch.start([{ ...steer, id: 0 }, finger])
  await expect(page.getByRole('button', { name: 'Boost' })).toHaveAttribute('aria-pressed', 'true')
  await page.clock.runFor(400)
  const c = (await three.transform('ship'))!
  await touch.end()
  // The ship was already at full speed: Boost must add clearly more.
  expect(dist(b, c)).toBeGreaterThan(dist(a, b) * 1.2)
})

test('the soft edge turns the ship back, and it never ends inside the sun', async ({
  page,
  three,
  isMobile,
}) => {
  test.skip(isMobile, 'keyboard on a laptop')
  test.slow() // about 14.5 s of frames stepped under software WebGL
  await flyPaused(page)
  await foldAutopilot(page)
  // Straight at the sun first: it slides around it instead of passing through.
  await page.keyboard.down('w')
  let closest = Infinity
  for (let i = 0; i < 10; i++) {
    await page.clock.runFor(500)
    closest = Math.min(closest, fromSun((await three.transform('ship'))!))
  }
  expect(closest).toBeGreaterThan(LAYOUT.sun.radius)
  expect(closest).toBeLessThan(LAYOUT.sun.radius + 3)
  await page.keyboard.down('Shift')
  await page.clock.runFor(9000)
  await page.keyboard.up('Shift')
  await page.keyboard.up('w')
  const far = (await three.transform('ship'))!
  expect(fromSun(far)).toBeGreaterThan(LAYOUT.edge * 0.8)
  expect(fromSun(far)).toBeLessThanOrEqual(LAYOUT.edgeHard + 0.01)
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
  // The canvas resize lands in real time: step frames until the labels are placed again.
  const label = page.locator('.flight-label[data-near]')
  await expect(async () => {
    await page.clock.runFor(100)
    await expect(label).toBeVisible({ timeout: 500 })
    const box = (await label.boundingBox())!
    expect(box.x + box.width).toBeGreaterThan(0)
    expect(box.x).toBeLessThan(390)
  }).toPass({ timeout: 15_000 })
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
