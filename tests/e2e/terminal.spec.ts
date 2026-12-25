import type { Page } from '@playwright/test'
import { destinations } from '../../src/lib/destinations.ts'
import { flightHud, expect, test, waitForUniverse } from './support/universe.ts'
import { HELD_BACK, landAt, pickInAutopilot } from './support/flight.ts'

// Feature 005, contracts/overlay.md: opening and closing over every page and scene, and the history
// step that lets Back close it (O1 to O12).
test.use({ patient: true })

const terminal = (page: Page) => page.getByRole('dialog', { name: 'Terminal' })
/** The one in use: in flight the plain header's button is still there, but inert. */
const opener = (page: Page) =>
  page.locator(':not([inert]) > nav, .hero, .flight-hud').getByRole('button', { name: 'Terminal' })
const layer = (page: Page) => page.locator('.universe-layer')
const step = (page: Page) =>
  page.evaluate(() => (history.state as { spTerminal?: boolean } | null)?.spTerminal === true)

async function open(page: Page) {
  await opener(page).click()
  await expect(terminal(page)).toBeVisible()
  expect(await step(page)).toBe(true)
}
async function expectClosed(page: Page) {
  await expect(terminal(page)).toHaveCount(0)
  await expect.poll(() => step(page)).toBe(false)
  await expect(page.locator('html')).not.toHaveAttribute('data-terminal')
}

/** Every way to close it (O7, O8). */
const WAYS: [string, (page: Page) => Promise<unknown>][] = [
  [
    'exit',
    async (page) => {
      await page.getByRole('textbox', { name: 'Command' }).fill('exit')
      await page.keyboard.press('Enter')
    },
  ],
  ['Esc', (page) => page.keyboard.press('Escape')],
  ['Off', (page) => page.getByRole('button', { name: /^OFF/ }).click()],
  ['the shortcut', (page) => page.keyboard.press('Control+Backquote')],
  ['Back', (page) => page.goBack()],
]

test.describe('a reload while it is open (O11)', () => {
  test('on a plain page: closed, the left-over step gone, and one Back leaves', async ({
    page,
  }) => {
    await page.goto('/about')
    await page.goto('/contact')
    await open(page)
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expectClosed(page)
    await expect(page).toHaveURL(/\/contact$/)
    // The page still works, and it opens again.
    await open(page)
    await page.keyboard.press('Escape')
    await expectClosed(page)
    await page.goBack()
    await expect(page).toHaveURL(/\/about$/)
  })

  test('on a shared link while its 3D loads: the same, and the page stays right', async ({
    page,
  }) => {
    await page.goto('/about')
    await page.goto('/projects/project-1')
    // Over the page, before or during its 3D: the 3D is given up (O5).
    await page.keyboard.press('Control+Backquote')
    await expect(terminal(page)).toBeVisible()
    await page.reload()
    await expectClosed(page)
    await expect(page).toHaveURL(/\/projects\/project-1$/)
    await expect(flightHud(page)).toHaveAttribute('data-at', '/projects/project-1', {
      timeout: 60_000,
    })
    await expect(page).toHaveURL(/\/projects\/project-1$/)
  })
})

test('nothing of it is downloaded before the first press, and no 3D on a plain page', async ({
  page,
}) => {
  const files: string[] = []
  page.on('response', async (response) => {
    const url = response.url()
    if (/\.(js|css|woff2)$/.test(url)) files.push(url)
  })
  await page.goto('/colophon')
  await page.waitForLoadState('networkidle')
  expect(files.filter((url) => /vt323/i.test(url))).toEqual([])
  const before = files.length
  await open(page)
  await expect.poll(() => files.some((url) => /vt323.*woff2$/i.test(url))).toBe(true)
  const added = files.slice(before)
  expect(added.every((url) => new URL(url).origin === new URL(page.url()).origin)).toBe(true)
  await expect(page.locator('canvas')).toHaveCount(0)
})

test.describe('over a plain page', () => {
  for (const [name, close] of WAYS)
    test(`${name} leaves the page, its scroll and the focus as they were`, async ({ page }) => {
      await page.goto('/about')
      await page.goto('/colophon')
      const title = await page.title()
      const entries = await page.evaluate(() => history.length)
      await open(page)
      expect(await page.evaluate(() => history.length)).toBe(entries + 1)
      await close(page)
      await expectClosed(page)
      await expect(page).toHaveURL(/\/colophon$/)
      await expect(page).toHaveTitle(title)
      await expect(opener(page)).toBeFocused()
      expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBeNull()
      await page.goBack()
      await expect(page).toHaveURL(/\/about$/)
    })

  test('Forward does nothing afterwards (O10)', async ({ page }) => {
    await page.goto('/about')
    await open(page)
    await page.goBack()
    await expectClosed(page)
    await page.evaluate(() => history.forward())
    await page.waitForTimeout(500)
    await expectClosed(page)
    await expect(page).toHaveURL(/\/about$/)
  })

  test('closed and opened again at once: one step only', async ({ page }) => {
    await page.goto('/about')
    await page.goto('/contact')
    await open(page)
    await page.keyboard.press('Control+Backquote')
    await page.keyboard.press('Control+Backquote')
    await expect(terminal(page)).toHaveAttribute('data-phase', 'open')
    expect(await step(page)).toBe(true)
    await page.keyboard.press('Escape')
    await expectClosed(page)
    await page.goBack()
    await expect(page).toHaveURL(/\/about$/)
  })

  test('the page behind neither scrolls nor shifts (D-112)', async ({ page, isMobile }) => {
    await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
    await page.goto('/about')
    // The header is complete, so nothing else can move the page.
    await expect(page.getByRole('button', { name: 'Enter the universe' })).toBeVisible()
    await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }))
    const place = () =>
      page.evaluate(() => {
        const box = document.querySelector('main')!.getBoundingClientRect()
        return { x: box.x, y: box.y, width: box.width }
      })
    const before = await place()
    await page.keyboard.press('Control+Backquote')
    await expect(terminal(page)).toBeVisible()
    expect(await place()).toEqual(before)
    if (!isMobile) {
      await page.mouse.move(20, 20)
      await page.mouse.wheel(0, 600)
    }
    await page.keyboard.press('PageDown')
    await page.waitForTimeout(300)
    expect(await place()).toEqual(before)
    await page.keyboard.press('Escape')
    await expectClosed(page)
    expect(await place()).toEqual(before)
  })

  test('"Enter the universe" joins the header without a second row', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('sp:view', 'plain'))
    await page.goto('/about')
    const enter = page.getByRole('button', { name: 'Enter the universe' })
    await expect(enter).toBeVisible()
    for (const width of [320, 360, 390, 412, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      const rows = [enter, opener(page), page.locator('.home-link')].map(async (item) => {
        const box = (await item.boundingBox())!
        return Math.round(box.y + box.height / 2)
      })
      expect(new Set(await Promise.all(rows)).size, `rows at ${width} px`).toBe(1)
      const label = (await enter.innerText()).trim()
      if (width >= 760) expect(label).toBe('Enter the universe')
    }
  })

  test('the button fits the header at 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('/about')
    await expect(opener(page)).toBeInViewport()
    const wide = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(wide).toBeLessThanOrEqual(320)
  })
})

test.describe('over the hero', () => {
  test('opens, holds the picture still, and closes with the focus back', async ({ page }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
    await open(page)
    await expect(page).toHaveURL(/\/$/)
    const phase = () => page.locator('.hero').getAttribute('data-phase')
    const held = await phase()
    await page.waitForTimeout(1500)
    expect(await phase()).toBe(held)
    await page.goBack()
    await expectClosed(page)
    await expect(layer(page)).toHaveAttribute('data-journey', 'hero')
    await expect(opener(page)).toBeFocused()
  })

  test('nothing during the loading screen or a warp, then or later (O4)', async ({ page }) => {
    let slow = true
    await page.route('**/_next/static/chunks/**', async (route) => {
      if (slow) await new Promise((done) => setTimeout(done, 1000))
      await route.continue()
    })
    await page.goto('/')
    await waitForUniverse(page, 'loading')
    await page.keyboard.press('Control+Backquote')
    slow = false
    await waitForUniverse(page, 'ready')
    await page.getByRole('button', { name: 'Launch' }).click()
    await expect(layer(page)).toHaveAttribute('data-journey', 'warping')
    await page.keyboard.press('Control+Backquote')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 60_000 })
    await expect(terminal(page)).toHaveCount(0)
    expect(await step(page)).toBe(false)
  })
})

test.describe('in flight', () => {
  const fly = async (page: Page) => {
    await page.goto('/system')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 60_000 })
  }

  test('the backtick alone opens it, the ship waits, and Back only closes it (O3, O8)', async ({
    page,
    three,
  }) => {
    test.slow()
    await fly(page)
    await page.locator('#flight-area').focus()
    await page.keyboard.press('Backquote')
    await expect(terminal(page)).toBeVisible()
    // Inside, the same key types.
    const line = page.getByRole('textbox', { name: 'Command' })
    await line.focus()
    await expect(line).toHaveValue('')
    await page.keyboard.press('Backquote')
    await expect(line).toHaveValue('`')
    const before = (await three.transform('ship'))!
    await page.keyboard.press('KeyW')
    await page.waitForTimeout(800)
    expect((await three.transform('ship'))!).toEqual(before)
    await page.goBack()
    await expectClosed(page)
    await expect(page).toHaveURL(/\/system$/)
    await expect(flightHud(page)).toHaveAttribute('data-journey', /flying|approaching/)
    await expect(page.locator('#flight-area')).toBeFocused()
  })

  test('an autopilot flight waits and then goes on', async ({ page }) => {
    test.slow()
    await fly(page)
    // Far away and with motion, so the flight takes seconds: reduced motion lands almost at once.
    const far = destinations.filter((d) => d.group === 'Projects').at(-1)!.id
    await pickInAutopilot(page, far)
    await open(page)
    await expect(flightHud(page)).toHaveAttribute('data-autopilot', 'closed')
    await page.waitForTimeout(1500)
    await expect(flightHud(page)).toHaveAttribute('data-target', far)
    await page.keyboard.press('Escape')
    await expectClosed(page)
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'landed', { timeout: 90_000 })
  })

  test('over a card: it steps aside and comes back; Back twice then takes off (O9)', async ({
    page,
  }) => {
    test.slow()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await fly(page)
    await landAt(page, '/contact')
    const card = page.locator('.land-card')
    await opener(page).click()
    await expect(terminal(page)).toBeVisible()
    await expect(card).toBeHidden()
    await page.keyboard.press('Escape')
    await expectClosed(page)
    await expect(card).toBeVisible()
    expect(await card.evaluate((element) => element.contains(document.activeElement))).toBe(true)
    await expect(page).toHaveURL(/\/contact$/)
    await opener(page).click()
    await expect(terminal(page)).toBeVisible()
    await page.evaluate(() => {
      history.back()
      setTimeout(() => history.back(), 60)
    })
    await expect(terminal(page)).toHaveCount(0)
    await expect(page).toHaveURL(/\/system$/, { timeout: 60_000 })
  })
})

test('a shared link whose 3D is loading: it stays plain (O5)', async ({ page }) => {
  await page.goto('/projects/project-1')
  await expect(page.locator('html')).toHaveAttribute('data-universe', /checking|loading/)
  await page.keyboard.press('Control+Backquote')
  await expect(terminal(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expectClosed(page)
  await expect(page.getByRole('button', { name: 'Enter the universe' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
})

test.describe('its files don’t arrive', () => {
  test.use({ allowedConsoleErrors: [HELD_BACK] })

  test('a notice with the map; the next press tries again (quickstart 22)', async ({ page }) => {
    await page.goto('/about')
    const chunks = '**/_next/static/chunks/*.js'
    await page.route(chunks, async (route) => {
      const response = await route.fetch()
      if ((await response.text()).includes('sp:terminal-entry')) await route.abort()
      else await route.fulfill({ response })
    })
    await opener(page).click()
    const notice = page.getByRole('alert').filter({ hasText: 'The terminal didn’t load' })
    await expect(notice).toBeVisible()
    await expect(notice.getByRole('link', { name: 'Open the map' })).toHaveAttribute(
      'href',
      '/system',
    )
    expect(await step(page)).toBe(false)
    await page.unroute(chunks)
    await open(page)
    await expect(notice).toHaveCount(0)
  })
})
