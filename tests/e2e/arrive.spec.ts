import type { Page } from '@playwright/test'
import { destinations } from '../../src/lib/destinations.ts'
import { motion } from '../../tokens/generated/tokens.ts'
import { HELD_BACK, parkOnMap, pickInAutopilot } from './support/flight.ts'
import { expect, flightHud, readManifest, test, waitForUniverse } from './support/universe.ts'

// US3: shared links (FR-032 to FR-035, contracts/routes.md rules 20 to 27 and › The page wins).
// Real time: downloads, software rendering and the print-in all run as a visitor would see them.
test.describe.configure({ timeout: 90_000 })
test.use({ allowedConsoleErrors: [HELD_BACK] })
test.use({ patient: true })

const MANIFEST = '**/universe/files.json'
const PROJECT = destinations.find((d) => d.group === 'Projects')!
const html = (page: Page) => page.locator('html')
const enter = (page: Page) => page.getByRole('button', { name: 'Enter the universe' })
const announcer = (page: Page) => page.locator('#announcer')

/** Records what the visit went through: the journey's phases, and a loading screen or a hero. */
async function recordVisit(page: Page) {
  await page.addInitScript(() => {
    const seen: string[] = []
    Object.assign(window, { __spVisit: seen })
    const note = (what: string | null | undefined) => {
      if (what && seen.at(-1) !== what) seen.push(what)
    }
    new MutationObserver(() => {
      note(document.querySelector('.universe-layer')?.getAttribute('data-journey'))
      const scene = document.querySelector('.universe-layer')?.getAttribute('data-scene')
      if (scene) note(`scene:${scene}`)
      if (document.querySelector('[role="progressbar"]')) note('loading screen')
    }).observe(document, { subtree: true, childList: true, attributes: true })
  })
  return () => page.evaluate(() => (window as unknown as { __spVisit: string[] }).__spVisit)
}

async function expectCard(page: Page, id: string) {
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed', { timeout: 60_000 })
  await expect(flightHud(page)).toHaveAttribute('data-at', id)
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.locator('#land-title')).toBeFocused()
  await expect(page).toHaveURL((url) => url.pathname === id)
}

test('a shared link: its page at once, then the scene prints in with the card open (rule 21)', async ({
  page,
  three,
}) => {
  const visit = await recordVisit(page)
  await page.goto(PROJECT.id)
  await expect(page.getByRole('heading', { level: 1, name: PROJECT.name })).toBeVisible()
  await expect(html(page)).toHaveAttribute('data-view', 'plain')
  await waitForUniverse(page, 'loading')
  // Behind the page: readable, reachable, nothing drawn over it.
  await expect(page.locator('#main')).toHaveJSProperty('inert', false)
  const title = await page.title()
  const entries = await page.evaluate(() => history.length)
  await expectCard(page, PROJECT.id)
  await expect(announcer(page)).toHaveText(`Universe on. ${PROJECT.name}`)
  await expect(html(page)).toHaveAttribute('data-view', 'universe')
  await expect(page.locator('#main')).toHaveJSProperty('inert', true)
  await expect(page).toHaveTitle(title)
  expect(await page.evaluate(() => history.length)).toBe(entries)
  expect((await three.transform('ship'))!.visible).toBe(false)
  // No loading screen, hero or warp on the way (FR-032), and nothing remembered.
  const seen = await visit()
  expect(seen).toContain('printing')
  for (const never of ['loading screen', 'warping', 'scene:observatory'])
    expect(seen).not.toContain(never)
  expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBeNull()

  // Rule 5: take-off settles on /system in the same entry.
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/system$/, { timeout: 30_000 })
  expect(await page.evaluate(() => history.length)).toBe(entries)
  // The hero is still ahead (scenario 6).
  await page.getByRole('button', { name: 'Start from the beginning' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('.universe-layer')).toHaveAttribute('data-journey', 'hero', {
    timeout: 60_000,
  })
  await expect(page.locator('#hero-name')).toBeFocused()
})

test('a shared link to the black hole: printed in beside it, and take-off stays there (feature 006, V10)', async ({
  page,
}) => {
  const visit = await recordVisit(page)
  await page.goto('/dev/null')
  await expect(page.getByRole('heading', { level: 1, name: '/dev/null' })).toBeVisible()
  await expectCard(page, '/dev/null')
  await expect(flightHud(page)).toHaveAttribute('data-area', 'void')
  await expect(page.locator('#land-title')).toHaveText('Things that fell in')
  expect(await visit()).not.toContain('warping')
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/system$/, { timeout: 30_000 })
  await expect(flightHud(page)).toHaveAttribute('data-area', 'void')
  await expect(flightHud(page)).toHaveAttribute('data-in-range', '/dev/null')
})

test('/system: the map, then free flight beside Earth with the first flight’s help (rule 22)', async ({
  page,
  isMobile,
}) => {
  await page.goto('/system')
  await expect(page.getByRole('heading', { level: 1, name: 'Map' })).toBeVisible()
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 60_000 })
  await expect(announcer(page)).toHaveText('Universe on. Solar system')
  await expect(flightHud(page)).toHaveAttribute('data-autopilot', isMobile ? 'closed' : 'open')
  await expect(page.locator('.flight-hint')).toBeAttached()
  await expect(page).toHaveURL(/\/system$/)
  // On a phone the button shows "Start", and the whole bar still fits 320 px.
  await page.setViewportSize({ width: 320, height: 640 })
  const boxes = await page
    .locator('.flight-bar button')
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON() as DOMRect))
  for (const box of boxes) {
    expect(box.left).toBeGreaterThanOrEqual(0)
    expect(box.right).toBeLessThanOrEqual(320)
  }
  await expect(page.getByRole('button', { name: 'Start from the beginning' })).toBeVisible()
})

test('reduced motion: the scene fades in, with no dots', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/contact')
  await expectCard(page, '/contact')
})

test.describe('the page wins', () => {
  for (const [what, act] of [
    ['a scroll', (page: Page) => page.mouse.wheel(0, 200)],
    ['a key', (page: Page) => page.keyboard.press('Tab')],
    ['a press', (page: Page) => page.mouse.click(5, 300)],
  ] as const)
    test(`${what} before the print-in: the page stays, and offers the universe`, async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile && what === 'a scroll', 'no wheel on a phone')
      let release = () => {}
      const held = new Promise<void>((resolve) => (release = resolve))
      await page.route(MANIFEST, async (route) => {
        await held
        await route.continue().catch(() => {})
      })
      await page.setViewportSize({ width: page.viewportSize()!.width, height: 400 })
      await page.goto(PROJECT.id)
      await waitForUniverse(page, 'loading')
      await expect(enter(page)).toHaveCount(0)
      await act(page)
      await waitForUniverse(page, 'off')
      await expect(enter(page)).toBeVisible()
      release()
      await page.waitForTimeout(1500)
      await expect(html(page)).toHaveAttribute('data-universe', 'off')
      await expect(page.locator('canvas')).toHaveCount(0)
      await expect(page.locator('#main')).toHaveJSProperty('inert', false)
    })
})

test.describe('the 8 s limit', () => {
  test.use({ patient: false })

  test('after 8 s of loading the page stays (D-096)', async ({ page }) => {
    await page.route(MANIFEST, () => {}) // never answered
    await page.addInitScript(() => {
      const when: Record<string, number> = {}
      Object.assign(window, { __spWhen: when })
      new MutationObserver(() => {
        when[document.documentElement.dataset.universe ?? ''] ??= performance.now()
        const { universe } = document.documentElement.dataset
        // The first `off` is before the start: only the one after `loading` counts.
        if (universe === 'loading') delete when.off
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-universe'] })
    })
    await page.goto(PROJECT.id)
    await waitForUniverse(page, 'loading')
    await expect(html(page)).toHaveAttribute('data-universe', 'off', { timeout: 20_000 })
    // Timed in the page: this test may look late.
    const took = await page.evaluate(() => {
      const { loading, off } = (window as unknown as { __spWhen: Record<string, number> }).__spWhen
      return off! - loading!
    })
    expect(took).toBeGreaterThan(motion.arrival.deadline - 1500)
    expect(took).toBeLessThan(motion.arrival.deadline + 3000)
    await expect(enter(page)).toBeVisible()
    await expect(page.getByRole('alert').filter({ hasText: /universe stopped/i })).toHaveCount(0)
  })
})

test.describe('where the universe may not start', () => {
  // `/nope` is a real 404.
  test.use({ allowedConsoleErrors: [/status of 404/] })

  test('no 3D file is asked for (rules 23, 24; FR-035)', async ({ page, request }) => {
    const manifest = await readManifest(request)
    const paths = new Set(
      [...manifest.files, ...(manifest.system?.files ?? [])].map((file) => file.path),
    )
    const asked: string[] = []
    page.on('request', (sent) => {
      const { pathname } = new URL(sent.url())
      if (paths.has(pathname) || pathname === '/universe/files.json') asked.push(pathname)
    })
    for (const path of ['/colophon', '/projects']) {
      if (path === '/projects')
        await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
      await page.goto(path)
      await expect(enter(page)).toBeVisible()
    }
    // Plain view is remembered from here on.
    for (const path of [PROJECT.id, '/system']) {
      await page.goto(path)
      await expect(enter(page)).toBeVisible()
      await page.waitForLoadState('networkidle')
    }
    expect(asked).toEqual([])
  })
})

test('"Enter the universe" on a place’s page: it counts, a scroll does not stop it, a press does (rule 25)', async ({
  page,
}) => {
  let hold = true
  await page.route(MANIFEST, (route) => (hold ? undefined : route.continue()))
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('sp:test-seeded')) {
      sessionStorage.setItem('sp:test-seeded', '1')
      localStorage.setItem('sp:view', 'plain')
    }
  })
  await page.goto('/about')
  await enter(page).click()
  const entering = page.getByRole('button', { name: 'Entering… press to stop' })
  await expect(entering).toHaveText(/^Entering… \d+%/)
  await expect(announcer(page)).toHaveText('Loading the universe')
  await waitForUniverse(page, 'loading')
  await page.evaluate(() => window.scrollTo(0, 80))
  await page.waitForTimeout(300)
  await expect(html(page)).toHaveAttribute('data-universe', 'loading')
  await entering.click()
  await waitForUniverse(page, 'off')
  hold = false
  await enter(page).click()
  await expectCard(page, '/about')
  expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBe('universe')
})

test('from the hero’s sections: the page stays plain, and the button prints in at once (D-092)', async ({
  page,
}) => {
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await page.locator(`main a[href="${PROJECT.id}"]`).first().click()
  await expect(page.getByRole('heading', { level: 1, name: PROJECT.name })).toBeVisible()
  await page.waitForTimeout(1000)
  await expect(flightHud(page)).toHaveCount(0)
  await enter(page).click()
  await expectCard(page, PROJECT.id)
  // Back closes the card, then returns to the hero (rule 10).
  await page.goBack()
  await expect(page.locator('.universe-layer')).toHaveAttribute('data-journey', 'hero', {
    timeout: 60_000,
  })
})

test('from the map while the flight is paused: it goes on where it was (rule 26)', async ({
  page,
  three,
}) => {
  await page.goto('/system')
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 60_000 })
  await parkOnMap(page)
  const before = (await three.transform('ship'))!
  await enter(page).click()
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 60_000 })
  const after = (await three.transform('ship'))!
  expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeLessThan(0.5)
})

test('taking off from a shared link leaves the ship beside its place', async ({ page }) => {
  // A mission far from Earth, where a flight would otherwise begin.
  const far = destinations.filter((d) => d.group === 'Projects').at(-1)!
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(far.id)
  await expectCard(page, far.id)
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/system$/, { timeout: 30_000 })
  await page.waitForTimeout(1000)
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'approaching')
  await expect(flightHud(page)).toHaveAttribute('data-in-range', far.id)
})

test('after an earlier landing, a page printed in still takes off to /system (rule 5)', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  // A flight that landed once, then went back to the hero.
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await page.getByRole('button', { name: /Launch/ }).click()
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 60_000 })
  await pickInAutopilot(page, '/contact')
  await expectCard(page, '/contact')
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/system$/, { timeout: 30_000 })
  // This visit began on the hero, and the button says so.
  await page.getByRole('button', { name: /Observatory/ }).click()
  await expect(page.locator('.universe-layer')).toHaveAttribute('data-journey', 'hero', {
    timeout: 60_000,
  })
  await page.locator(`main a[href="${PROJECT.id}"]`).first().click()
  await expect(page.getByRole('heading', { level: 1, name: PROJECT.name })).toBeVisible()
  await enter(page).click()
  await expectCard(page, PROJECT.id)
  await expect(page.getByRole('button', { name: 'Start from the beginning' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/system$/, { timeout: 30_000 })
  await expect(flightHud(page)).toHaveAttribute('data-in-range', PROJECT.id)
})

test('a flight paused beside a place still offers to land there (rule 26)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/contact')
  await expectCard(page, '/contact')
  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(/\/system$/, { timeout: 30_000 })
  await parkOnMap(page)
  await enter(page).click()
  await expect(flightHud(page)).toHaveAttribute('data-journey', 'approaching', { timeout: 60_000 })
  await page.getByRole('button', { name: /^Land/ }).click()
  await expectCard(page, '/contact')
})
