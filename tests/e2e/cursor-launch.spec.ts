import type { APIRequestContext, Page } from '@playwright/test'
import { shipPose } from '../../src/universe/logic/ship-pose.ts'
import { motion, palette } from '../../tokens/generated/tokens.ts'
import { angle, expectLook, lookNow, nose, waitForCursor, type Look } from './support/cursor.ts'
import { expectLanded, pauseClock, pickInAutopilot, stepUntilAttr } from './support/flight.ts'
import {
  expect,
  flightHud,
  launch,
  loseContext,
  readManifest,
  skipWarp,
  test,
  TEST_DATE,
  waitForUniverse,
} from './support/universe.ts'

// Feature 008, US4: the visitor's rocket leads through the launch and is the ship (quickstart 23 to 29).

interface Drawn {
  x: number
  y: number
  angle: number
  long: number
  wide: number
}

/** Notes every rocket in the warp's current frame: `translate`, `rotate`, `scale`, as the painter does. */
async function watchWarp(page: Page) {
  await page.addInitScript(() => {
    const rockets: { x: number; y: number; angle: number; long: number; wide: number }[] = []
    const ever = { count: 0 }
    Object.assign(window, { __spRockets: rockets, __spEver: ever })
    const proto = CanvasRenderingContext2D.prototype
    const { clearRect, translate, rotate, scale } = proto
    const mine = (ctx: CanvasRenderingContext2D) => ctx.canvas.className === 'universe-warp'
    let at = { x: 0, y: 0, angle: 0 }
    proto.clearRect = function (...args) {
      if (mine(this)) rockets.length = 0
      clearRect.apply(this, args)
    }
    proto.translate = function (x, y) {
      if (mine(this)) at = { x, y, angle: 0 }
      translate.call(this, x, y)
    }
    proto.rotate = function (turn) {
      if (mine(this)) at.angle = (turn * 180) / Math.PI
      rotate.call(this, turn)
    }
    proto.scale = function (long, wide) {
      if (mine(this)) ever.count = rockets.push({ ...at, long, wide }) + ever.count
      scale.call(this, long, wide)
    }
  })
}
const drawn = (page: Page) =>
  page.evaluate(() => (window as unknown as { __spRockets: Drawn[] }).__spRockets.slice())
/** Whether any frame since the page loaded had a rocket. */
const everDrawn = (page: Page) =>
  page.evaluate(() => (window as unknown as { __spEver: { count: number } }).__spEver.count > 0)
/** The painter's own rocket, which climbs away when nobody leads (warp/painter.ts). */
const CLIMBS = (-1 * 180) / Math.PI

/** The waiting ship as the last frame drew it: the front of its hull in px, and the way it points. */
const realShip = (page: Page) =>
  page.evaluate(
    ({ cream, fov }) => {
      interface M4 {
        elements: number[]
        clone: () => M4
        invert: () => M4
        multiply: (other: M4) => M4
      }
      interface Node {
        isMesh?: boolean
        matrixWorld: M4
        modelViewMatrix: M4
        material?: { color?: { getHexString: () => string } }
        geometry?: {
          getAttribute: (name: string) => {
            count: number
            getX: (i: number) => number
            getY: (i: number) => number
            getZ: (i: number) => number
          }
        }
        traverse: (visit: (node: Node) => void) => void
      }
      type Found = { scenes: { getObjectByName: (name: string) => Node | undefined }[] }
      const { scenes } = (window as unknown as { __spThree: Found }).__spThree
      const ship = scenes.map((scene) => scene.getObjectByName('ship')).findLast(Boolean)!
      let hull: Node | undefined
      ship.traverse((node) => {
        if (`#${node.material?.color?.getHexString()}` === cream.toLowerCase()) hull ??= node
      })
      const zoom = innerHeight / 2 / Math.tan((fov * Math.PI) / 360)
      const onScreen = (m: number[], x: number, y: number, z: number) => {
        const at = (row: number) => m[row]! * x + m[row + 4]! * y + m[row + 8]! * z + m[row + 12]!
        return {
          x: innerWidth / 2 + (at(0) / -at(2)) * zoom,
          y: innerHeight / 2 - (at(1) / -at(2)) * zoom,
        }
      }
      const view = hull!.modelViewMatrix.clone().multiply(hull!.matrixWorld.clone().invert())
      const own = view.multiply(ship.matrixWorld).elements
      const tail = onScreen(own, 0, 0, 1.5)
      const tip = onScreen(own, 0, 0, -1.72)
      const turn = Math.atan2(tip.y - tail.y, tip.x - tail.x)
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
      const places = hull!.geometry!.getAttribute('position')
      let front = -Infinity
      for (let i = 0; i < places.count; i++) {
        const p = onScreen(
          hull!.modelViewMatrix.elements,
          places.getX(i),
          places.getY(i),
          places.getZ(i),
        )
        front = Math.max(front, p.x * cos + p.y * sin)
      }
      const aside = tip.y * cos - tip.x * sin
      return {
        x: front * cos - aside * sin,
        y: front * sin + aside * cos,
        angle: (turn * 180) / Math.PI,
      }
    },
    { cream: palette.cream, fov: motion.cameras.fov },
  )
const apart = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180)

/** Opens the hero with the mouse resting on Launch, and stops the clock. */
async function overLaunch(page: Page, look: Look = 'rocket') {
  await page.clock.install({ time: TEST_DATE })
  return restOnLaunch(page, look)
}
async function restOnLaunch(page: Page, look: Look = 'rocket') {
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
  if (look === 'rocket') await waitForCursor(page)
  const box = (await page.getByRole('button', { name: /Launch/ }).boundingBox())!
  const at = { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) }
  await page.mouse.move(at.x, at.y, { steps: 3 })
  await expectLook(page, look)
  await pauseClock(page)
  // The rocket has settled on the button.
  await page.clock.runFor(1500)
  return at
}
/** Holds the solar system's files back, so the warp waits; returns what lets them through. */
async function holdSystem(page: Page, request: APIRequestContext) {
  const { system } = await readManifest(request)
  const paths = new Set(system!.files.map((file) => file.path))
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route(
    (url) => paths.has(url.pathname),
    async (route) => {
      await held
      await route.continue()
    },
  )
  return release
}
const click = async (page: Page) => {
  await page.mouse.down()
  await page.mouse.up()
}
const phase = (page: Page) => page.locator('.universe-layer').getAttribute('data-journey')
/** Steps the paused clock until the hero is back: it has no flight HUD to ask. */
const untilHero = (page: Page) =>
  expect
    .poll(
      async () => {
        const now = await phase(page)
        if (now !== 'hero') await page.clock.runFor(100)
        return now
      },
      { timeout: 60_000, intervals: [0] },
    )
    .toBe('hero')

test.describe('with a mouse', () => {
  test.skip(({ isMobile }) => isMobile, 'a phone has no pointer')

  for (const view of ['top', 'chase', 'high'] as const)
    test(`one rocket from the pointer to the ship, ${view} (quickstart 23)`, async ({
      page,
      three,
    }) => {
      test.slow()
      expect(three).toBeDefined()
      await watchWarp(page)
      await page.addInitScript((camera) => localStorage.setItem('sp:camera', camera), view)
      await overLaunch(page)
      const from = { ...(await nose(page)), angle: await angle(page) }
      await click(page)
      // In the same step: the pointer has gone, and the warp draws the rocket in its place.
      expect(await lookNow(page)).toBe('none')
      const [first, ...others] = await drawn(page)
      expect(others).toEqual([])
      expect(Math.hypot(first!.x - from.x, first!.y - from.y)).toBeLessThan(1)
      expect(apart(first!.angle, from.angle)).toBeLessThan(0.5)
      expect([first!.long, first!.wide]).toEqual([1, 1])

      let last = first!
      let frames = 0
      for (let i = 0; i < 400 && (await phase(page)) === 'warping'; i++) {
        await page.clock.runFor(48)
        const now = await drawn(page)
        expect(await lookNow(page)).toBe('none')
        if ((await phase(page)) !== 'warping') break
        expect(now, `frame ${i}`).toHaveLength(1)
        expect(Math.hypot(now[0]!.x - last.x, now[0]!.y - last.y), `place ${i}`).toBeLessThan(110)
        last = now[0]!
        frames++
      }
      expect(frames).toBeGreaterThan(20)
      await stepUntilAttr(page, 'data-journey', 'flying')
      // The flash has cleared, and nobody has steered yet.
      await page.clock.runFor(motion.duration.warpFlash)
      expect(await drawn(page)).toEqual([])
      const ship = await realShip(page)
      expect(Math.hypot(last.x - ship.x, last.y - ship.y)).toBeLessThan(4)
      expect(apart(last.angle, ship.angle)).toBeLessThan(3)
      // Until the mouse moves no pointer shows (quickstart 25).
      expect(await lookNow(page)).toBe('none')
      await page.mouse.move(60, 760)
      await expectLook(page, 'mark')
    })

  test('it takes as long as without the rocket (quickstart 24)', async ({ page, request }) => {
    test.slow()
    await watchWarp(page)
    // Both start with the solar system's files there, so only the rocket differs.
    const { system } = await readManifest(request)
    const waiting = new Set(system!.files.map((file) => file.path))
    page.on('requestfinished', (done) => waiting.delete(new URL(done.url()).pathname))
    /** Steps of one frame until the scenes swap, then longer ones until the flight. */
    const time = async (start: () => Promise<void>) => {
      await expect
        .poll(async () => {
          if (waiting.size > 0) await page.clock.runFor(100)
          return waiting.size
        })
        .toBe(0)
      await start()
      let ms = 0
      let swapped = 0
      let rocket: Drawn | undefined
      while ((await phase(page)) === 'warping' && ms < 60_000) {
        await page.clock.runFor(swapped ? 48 : 16)
        ms += swapped ? 48 : 16
        if (ms >= 480) rocket ??= (await drawn(page))[0]
        const scene = await page.locator('.universe-layer').getAttribute('data-scene')
        if (scene === 'system') swapped ||= ms
      }
      return { swapped, ms, angle: rocket?.angle }
    }
    await overLaunch(page)
    const led = await time(() => click(page))
    await page.clock.resume()
    await page.goto('/about')
    await restOnLaunch(page)
    const alone = await time(() => page.getByRole('button', { name: /Launch/ }).press('Enter'))
    expect(led.angle).toBeDefined()
    expect(led.angle).not.toBeCloseTo(CLIMBS, 1)
    expect(alone.angle).toBeCloseTo(CLIMBS, 5)
    expect(led.swapped).toBeGreaterThan(0)
    expect(alone.swapped).toBeGreaterThan(0)
    expect(Math.abs(led.swapped - alone.swapped)).toBeLessThanOrEqual(32)
    expect(Math.abs(led.ms - alone.ms)).toBeLessThanOrEqual(96)
    expect(led.ms).toBeGreaterThanOrEqual(motion.duration.warp - motion.duration.warpFlash - 48)
  })

  test('while the solar system is late the rocket waits, and moving the mouse shows the mark (quickstart 25, 26)', async ({
    page,
    request,
  }) => {
    test.slow()
    const release = await holdSystem(page, request)
    await watchWarp(page)
    await overLaunch(page)
    await click(page)
    await page.clock.runFor(800)
    expect(await lookNow(page)).toBe('none')
    await page.mouse.move(400, 300)
    await expectLook(page, 'mark')
    await page.clock.runFor(2200)
    const [waiting] = await drawn(page)
    await page.clock.runFor(1000)
    expect(await phase(page)).toBe('warping')
    expect(await drawn(page)).toEqual([waiting])
    release()
    await stepUntilAttr(page, 'data-journey', 'flying')
    await page.clock.runFor(motion.duration.warpFlash)
    expect(await drawn(page)).toEqual([])
    expect(await lookNow(page)).toBe('mark')
  })

  test('a skip goes straight to the end; a Back brings the pointer back (quickstart 27)', async ({
    page,
    request,
  }) => {
    test.slow()
    const release = await holdSystem(page, request)
    await watchWarp(page)
    const at = await overLaunch(page)
    await click(page)
    await page.clock.runFor(500)
    await skipWarp(page)
    await page.clock.runFor(32)
    // At its end at once: a first visit's camera is the high one, so it faces up in the middle.
    const { width, height } = page.viewportSize()!
    const end = shipPose('high', 0, width, height)
    const skipped = await drawn(page)
    expect(skipped).toHaveLength(1)
    expect(Math.hypot(skipped[0]!.x - end.x, skipped[0]!.y - end.y)).toBeLessThan(2)
    expect(apart(skipped[0]!.angle, -90)).toBeLessThan(1)
    release()
    await expect(page).toHaveURL(/\/system$/)
    await page.goBack()
    await untilHero(page)
    await page.clock.runFor(1500)
    expect(await drawn(page)).toEqual([])
    await expectLook(page, 'rocket')
    expect(await nose(page)).toEqual(at)
  })

  for (const when of ['during the warp', 'in flight'] as const)
    test(`the 3D breaks ${when}: the pointer is there on the plain page (quickstart 27)`, async ({
      page,
    }) => {
      test.slow() // a warp under software WebGL
      await overLaunch(page)
      await click(page)
      if (when === 'in flight') {
        await skipWarp(page)
        await stepUntilAttr(page, 'data-journey', 'flying')
      } else await page.clock.runFor(500)
      await loseContext(page)
      await page.clock.resume()
      await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
      // Back without a move, and nothing of the flight's mark stays.
      await expectLook(page, 'rocket')
      await page.mouse.move(300, 300)
      await expectLook(page, 'rocket')
      await expect(page.locator('.universe-warp')).toHaveCount(0)
    })

  test('by keyboard, switched off and with reduced motion it is as before (quickstart 28)', async ({
    page,
  }) => {
    test.slow()
    await watchWarp(page)
    await overLaunch(page)
    const button = page.getByRole('button', { name: /Launch/ })
    await button.press('Enter')
    await page.clock.runFor(500)
    expect((await drawn(page)).map((rocket) => rocket.angle)).toEqual([CLIMBS])
    // The mouse was never part of it, so its mark shows.
    expect(await lookNow(page)).toBe('mark')

    await page.clock.resume()
    await page.goto('/about')
    await page.evaluate(() => localStorage.setItem('sp:cursor', 'off'))
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
    await pauseClock(page)
    await launch(page)
    await page.clock.runFor(500)
    expect((await drawn(page)).map((rocket) => rocket.angle)).toEqual([CLIMBS])
    expect(await lookNow(page)).toBe('system')

    await page.clock.resume()
    await page.evaluate(() => localStorage.removeItem('sp:cursor'))
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/about')
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await waitForCursor(page)
    await launch(page)
    await expect.poll(() => phase(page)).not.toBe('hero')
    expect(await lookNow(page)).not.toBe('none')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 30_000 })
    expect(await everDrawn(page)).toBe(false)
  })

  test('the return and the trip keep their own rocket, with the mark for the mouse (quickstart 29)', async ({
    page,
  }) => {
    test.slow()
    await watchWarp(page)
    await overLaunch(page)
    await click(page)
    await skipWarp(page)
    await stepUntilAttr(page, 'data-journey', 'flying')
    await page.clock.runFor(500)
    const climbing = async (phase: string) => {
      await stepUntilAttr(page, 'data-journey', phase)
      await page.clock.runFor(300)
      expect((await drawn(page)).map((rocket) => rocket.angle)).toEqual([CLIMBS])
      await page.mouse.move(420, 420)
      await page.mouse.move(400, 420)
      await expectLook(page, 'mark')
    }
    await pickInAutopilot(page, '/dev/null')
    await climbing('warping')
    await expectLanded(page, '/dev/null')
    // The card is open and the ship is out of sight.
    await expectLook(page, 'rocket')
    await page.keyboard.press('Escape')
    await stepUntilAttr(page, 'data-journey', 'approaching')
    await flightHud(page)
      .getByRole('button', { name: /Observatory/ })
      .click()
    await climbing('returning')
    await untilHero(page)
    await page.clock.runFor(1500)
    // Software WebGL may still be drawing those frames, and the page answers only after them.
    await expect.poll(() => lookNow(page), { timeout: 30_000 }).toBe('rocket')
  })
})

test('a tap launches as before (quickstart 28)', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone only')
  await watchWarp(page)
  await page.clock.install()
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
  await pauseClock(page)
  await page.getByRole('button', { name: /Launch/ }).tap()
  await page.clock.runFor(500)
  expect((await drawn(page)).map((rocket) => rocket.angle)).toEqual([CLIMBS])
  expect(await lookNow(page)).toBe('system')
})
