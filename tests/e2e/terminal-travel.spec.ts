import type { Page } from '@playwright/test'
import { destinations } from '../../src/lib/destinations.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import {
  expect,
  flightHud,
  isUniverseFile,
  listening,
  readManifest,
  recordRequests,
  TEST_DATE,
  test,
  waitForUniverse,
} from './support/universe.ts'
import {
  expectAirborne,
  expectLanded,
  flyPaused,
  HELD_BACK,
  parkOnMap,
  pauseClock,
  pickInAutopilot,
  stepUntilAttr,
} from './support/flight.ts'
import {
  commandLine,
  expectClosed,
  lastBlock,
  open,
  poweredOff,
  send,
  step,
  terminal,
} from './support/terminal.ts'

// Feature 005, contracts/overlay.md › Travelling (O13 to O19): `open` from everywhere, with the
// address, Back, the focus and the announcements as for a pick in the autopilot.
const layer = (page: Page) => page.locator('.universe-layer')
const area = (page: Page) => page.locator('#flight-area')
const said = (page: Page) => page.locator('#announcer')
const heading = (page: Page) => page.locator('main h1')
const historyLength = (page: Page) => page.evaluate(() => history.length)
/** The page's own clock, which these tests step. */
const now = (page: Page) => page.evaluate(() => performance.now())
const view = (page: Page) => page.evaluate(() => localStorage.getItem('sp:view'))

const project = destinations.find((d) => d.group === 'Projects')!
/** One place of each kind the ship can land at. */
const KINDS = [...new Map(destinations.map((d) => [d.group, d])).values()]

/** `open <name>` in the console, up to the start of the trip. */
async function travel(page: Page, name: string, says = '› AUTOPILOT ENGAGED') {
  await open(page)
  await send(page, `open ${name}`)
  await expect(lastBlock(page)).toContainText(says)
  await poweredOff(page)
}

test.describe('from the flight', () => {
  test('the console goes off, the ship flies there and lands within 7 s (O14, SC-004)', async ({
    page,
  }) => {
    test.slow() // many frames stepped under software WebGL
    await flyPaused(page)
    const entries = await historyLength(page)
    await open(page)
    await send(page, `open ${project.id.split('/').at(-1)!}`)
    const started = await now(page)
    await expect(lastBlock(page)).toContainText('› AUTOPILOT ENGAGED')
    await poweredOff(page)
    await expect(flightHud(page)).toHaveAttribute('data-target', project.id)
    await expect(area(page)).toBeFocused()
    await page.clock.runFor(20)
    await expect(said(page)).toHaveText(`Autopilot: flying to ${project.name}.`)
    await expect(page).toHaveURL(/\/system$/)
    await expectLanded(page, project.id)
    expect((await now(page)) - started).toBeLessThan(7000)
    await expect(page.locator('#land-title')).toBeFocused()
    expect(await page.title()).toContain(project.name)
    expect(await historyLength(page)).toBe(entries + 1)
    // Back is what it is for a landing from the autopilot: take-off, then the hero.
    await page.goBack()
    await expectAirborne(page, project.id)
    await page.clock.resume()
    await page.goBack()
    await expect(page).toHaveURL(/\/$/)
  })

  test('one place of each kind, from card to card; the card it is at only shows again (O15, O16)', async ({
    page,
  }) => {
    test.slow()
    await flyPaused(page, { reduce: true })
    for (const { id } of KINDS) {
      await travel(page, id)
      await stepUntilAttr(page, 'data-at', id)
      await expectLanded(page, id)
    }
    const { id } = KINDS.at(-1)!
    await travel(page, id, '› YOU ARE HERE')
    await expect(page.locator('.land-card')).toBeVisible()
    await expect(page.locator('#land-title')).toBeFocused()
    await expect(page).toHaveURL((url) => url.pathname === id)
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed')
    // Back goes from card to card, as after Next mission.
    const before = KINDS.at(-2)!.id
    await page.goBack()
    await stepUntilAttr(page, 'data-at', before)
    await expectLanded(page, before)
  })

  test('just before the autopilot arrives elsewhere: only the second place (quickstart 29)', async ({
    page,
    three,
  }) => {
    test.slow()
    await flyPaused(page)
    const first = destinations.filter((d) => d.group === 'Projects').at(-1)!.id
    await page.evaluate(() => {
      const seen: (string | null)[] = []
      ;(window as unknown as { __spAt: typeof seen }).__spAt = seen
      const hud = document.querySelector('.flight-hud')!
      new MutationObserver(() => seen.push(hud.getAttribute('data-at'))).observe(hud, {
        attributeFilter: ['data-at'],
      })
    })
    await pickInAutopilot(page, first)
    const away = async () => {
      const [ship, place] = [await three.transform('ship'), await three.transform(`at:${first}`)]
      return Math.hypot(ship!.x - place!.x, ship!.z - place!.z)
    }
    const all = await away()
    for (let i = 0; i < 200 && (await away()) > all * 0.15; i++) await page.clock.runFor(50)
    expect(await away(), 'just before it arrives').toBeLessThanOrEqual(all * 0.15)
    await expect(flightHud(page)).toHaveAttribute('data-target', first)
    await travel(page, '/contact')
    await expect(flightHud(page)).toHaveAttribute('data-target', '/contact')
    await expectLanded(page, '/contact')
    const seen = await page.evaluate(() => (window as unknown as { __spAt: string[] }).__spAt)
    expect(seen).toContain('/contact')
    expect(seen).not.toContain(first)
  })

  test('a folder moves nothing; Esc right after open calls the trip off', async ({ page }) => {
    test.slow()
    await flyPaused(page)
    await open(page)
    await send(page, 'open projects')
    await expect(lastBlock(page)).toContainText('open: projects is a folder. Try ls projects')
    await page.clock.runFor(2000)
    await expect(terminal(page)).toBeVisible()
    await send(page, 'open contact')
    await page.keyboard.press('Escape')
    await poweredOff(page)
    await page.clock.runFor(1000)
    await expect(flightHud(page)).not.toHaveAttribute('data-target')
    await expect(page).toHaveURL(/\/system$/)
  })
})

test('from the hero: a crossfade and no warp, then as Continue flight (O13, FR-016)', async ({
  page,
}) => {
  test.slow()
  await page.clock.install({ time: TEST_DATE })
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
  await pauseClock(page)
  const entries = await historyLength(page)
  await travel(page, project.id)
  await expect(layer(page)).toHaveAttribute('data-journey', 'warping')
  // By now the crossfade has swapped the scenes; the warp would still be leaving the hero.
  await page.clock.runFor(motion.duration.reduced)
  await expect(layer(page)).toHaveAttribute('data-scene', 'system')
  await expectLanded(page, project.id)
  expect(await historyLength(page)).toBe(entries + 2)
  await page.goBack()
  await expectAirborne(page, project.id)
  await page.clock.resume()
  await page.goBack()
  await expect(page).toHaveURL(/\/$/)
  await expect(layer(page)).toHaveAttribute('data-scene', 'observatory', { timeout: 15_000 })
})

test.describe('where a page shows (O18, O19, quickstart 13)', () => {
  test.use({ allowedConsoleErrors: [HELD_BACK] })

  test('a plain page: the place’s page within 2 s, focus on its heading, no 3D', async ({
    page,
    request,
  }) => {
    const manifest = await readManifest(request)
    await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
    await page.goto('/about')
    await page.waitForLoadState('networkidle')
    const requests = recordRequests(page)
    await open(page)
    await send(page, `open ${project.id}`)
    const started = Date.now()
    await expect(lastBlock(page)).toContainText(`› OPENING ${project.id}`)
    await expect(page).toHaveURL((url) => url.pathname === project.id)
    await expect(heading(page)).toHaveText(project.name)
    await expect(heading(page)).toBeFocused()
    // CI is slower than a visitor's device.
    if (!process.env.CI) expect(Date.now() - started).toBeLessThan(2000)
    await expectClosed(page)
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(requests.filter((url) => isUniverseFile(url, manifest))).toEqual([])
    expect(await view(page)).toBe('plain')
    await page.goBack()
    await expect(page).toHaveURL(/\/about$/)
    await expectClosed(page)
  })

  test('the page it is on: closed, with the focus on its heading (O19)', async ({ page }) => {
    await page.goto('/colophon')
    await page.goto('/about')
    await open(page)
    await send(page, 'open about')
    await expect(lastBlock(page)).toContainText('› YOU ARE HERE')
    await expectClosed(page)
    await expect(heading(page)).toBeFocused()
    await expect(page).toHaveURL(/\/about$/)
    await page.goBack()
    await expect(page).toHaveURL(/\/colophon$/)
  })

  test('the home page scrolled past the hero: the plain page (D-092)', async ({ page }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await page.locator('#projects').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
    const place = await page.evaluate(() => window.scrollY)
    await page.keyboard.press('Control+Backquote')
    await expect(commandLine(page)).toBeVisible()
    await send(page, `open ${project.id}`)
    await expect(lastBlock(page)).toContainText(`› OPENING ${project.id}`)
    await expect(page).toHaveURL((url) => url.pathname === project.id)
    await expect(heading(page)).toHaveText(project.name)
    await expect(heading(page)).toBeFocused()
    await expect(flightHud(page)).toHaveCount(0)
    await expect(layer(page)).toHaveAttribute('data-journey', 'hero')
    expect(await view(page)).toBeNull()
    await page.goBack()
    await expect(page).toHaveURL(/\/$/)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(place, -2)
  })

  test('pressed the moment another page arrives: it opens all the same', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
    await page.goto('/system')
    await listening(page)
    const button = await page.getByRole('button', { name: 'Terminal' }).elementHandle()
    // Right after the address changed, before the page's own effects have run.
    await page.evaluate((opener) => {
      const push = history.pushState.bind(history)
      history.pushState = (...step: Parameters<typeof push>) => {
        push(...step)
        history.pushState = push
        queueMicrotask(() => (opener as HTMLElement).click())
      }
    }, button)
    await page.locator('#main').getByRole('link', { name: 'About', exact: true }).click()
    await expect(page).toHaveURL(/\/about$/)
    await expect(terminal(page)).toBeVisible()
    await expect(commandLine(page)).toBeVisible()
  })

  test('a flight paused under a page: the page, and Back still finds the flight', async ({
    page,
  }) => {
    test.slow()
    await flyPaused(page, { reduce: true })
    await page.clock.resume()
    await parkOnMap(page)
    await page.locator('#main').getByRole('link', { name: 'About', exact: true }).click()
    await expect(page).toHaveURL(/\/about$/)
    // A press while the address is still changing is forgotten (O4): the page has to be there.
    await expect(heading(page)).toHaveText('About')
    await open(page)
    await send(page, 'open null')
    await expect(lastBlock(page)).toContainText('› OPENING /dev/null')
    await expect(page).toHaveURL(/\/dev\/null$/)
    await expect(heading(page)).toBeFocused()
    expect(await step(page)).toBe(false)
    await expect(layer(page)).toHaveAttribute('data-journey', 'parked')
    await page.goBack()
    await page.goBack()
    await expect(page).toHaveURL(/\/system$/)
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying')
  })
})
