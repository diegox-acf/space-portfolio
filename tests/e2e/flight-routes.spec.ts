import type { Page } from '@playwright/test'
import { destinations } from '../../src/lib/destinations.ts'
import {
  expect,
  flightHud,
  flyIn,
  launch,
  TEST_DATE,
  test,
  waitForUniverse,
} from './support/universe.ts'
import {
  expectAirborne,
  expectLanded,
  flyPaused,
  landAt,
  pauseClock,
  stepUntilAttr,
} from './support/flight.ts'

// Flight and the address (feature 003's flight-routes.md, D-075), then the cards' rules (feature 004's
// contracts/routes.md).
const layer = (page: Page) => page.locator('.universe-layer')
const hero = (page: Page) => page.locator('#hero-name')

async function openHero(page: Page) {
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
}

/** The hero is back: on /, the sections below it, focus on its h1, nothing inert. */
async function expectHero(page: Page) {
  await expect(page).toHaveURL(/\/$/)
  await expect(layer(page)).toHaveAttribute('data-scene', 'observatory', { timeout: 15_000 })
  await expect(layer(page)).toHaveAttribute('data-journey', 'hero', { timeout: 15_000 })
  await expect(flightHud(page)).toHaveCount(0)
  await expect(hero(page)).toBeFocused()
  await expect(page.locator('#about')).toBeAttached()
  await expect(page.locator('#main')).toHaveJSProperty('inert', false)
  await expect(page.locator('html')).not.toHaveAttribute('data-flight')
}

test('rule 3: the Observatory button goes back to the hero', async ({ page }) => {
  await openHero(page)
  await flyIn(page)
  await expect(page).toHaveURL(/\/system$/)
  await page.getByRole('button', { name: 'Observatory' }).click()
  await expectHero(page)
  await expect(page.locator('#announcer')).toHaveText('Observatory.')
})

test('rule 4: Back from the flight plays the return', async ({ page }) => {
  await openHero(page)
  await flyIn(page)
  await page.goBack()
  await expectHero(page)
})

test("Forward after a return shows the plain map, it doesn't relaunch", async ({ page }) => {
  await openHero(page)
  await flyIn(page)
  await page.getByRole('button', { name: 'Observatory' }).click()
  await expectHero(page)
  await page.goForward()
  await expect(page).toHaveURL(/\/system$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Map' })).toBeVisible()
  await expect(flightHud(page)).toHaveCount(0)
  await expect(layer(page)).toBeHidden()
})

test('rule 9: a first load of /system is the plain map', async ({ page }) => {
  await page.goto('/system')
  await expect(page.getByRole('heading', { level: 1, name: 'Map' })).toBeVisible()
  await expect(flightHud(page)).toHaveCount(0)
})

test('rules 6 and 8: Terminal parks the flight on the plain map; home brings the hero', async ({
  page,
}) => {
  await openHero(page)
  await flyIn(page)
  await page.getByRole('button', { name: 'Terminal' }).click()
  await expect(layer(page)).toHaveAttribute('data-journey', 'parked')
  await expect(layer(page)).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: 'Map' })).toBeVisible()
  await expect(page.locator('#main')).toHaveJSProperty('inert', false)
  await expect(page).toHaveURL(/\/system$/)
  await page.locator('.home-link').click()
  await expectHero(page)
})

test('rule 7: Back to /system while parked resumes the flight', async ({ page }) => {
  await openHero(page)
  await flyIn(page)
  await page.getByRole('button', { name: 'Terminal' }).click()
  await expect(layer(page)).toHaveAttribute('data-journey', 'parked')
  // A link from the plain map, then Back to /system: the flight shows again.
  await page.getByRole('link', { name: 'About' }).first().click()
  await expect(page).toHaveURL(/\/about$/)
  await page.goBack()
  await expect(page).toHaveURL(/\/system$/)
  // Flying, or already near the innermost planet, which orbits on while the ship waits.
  await expect(flightHud(page)).toHaveAttribute('data-journey', /flying|approaching/)
  await expect(layer(page)).toBeVisible()
  await expect(page.locator('#flight-area')).toBeFocused()
})

test('Back during a warp ends on the hero', async ({ page }) => {
  await page.clock.install({ time: TEST_DATE })
  await openHero(page)
  await pauseClock(page)
  await launch(page)
  await page.clock.runFor(500)
  await expect(page).toHaveURL(/\/system$/)
  await page.goBack()
  // Stepped until the return has played, bounded by real time.
  await expect
    .poll(
      async () => {
        const at = await layer(page).getAttribute('data-journey')
        if (at !== 'hero') await page.clock.runFor(100)
        return at
      },
      { timeout: 30_000, intervals: [0] },
    )
    .toBe('hero')
  await page.clock.resume()
  await expectHero(page)
})

test('the plain page is inert only while flying', async ({ page }) => {
  await openHero(page)
  await expect(page.locator('#main')).toHaveJSProperty('inert', false)
  await flyIn(page)
  await expect(page.locator('#main')).toHaveJSProperty('inert', true)
  await expect(page.locator('body > header')).toHaveJSProperty('inert', true)
  await expect(page.getByRole('link', { name: 'Skip to flight' })).toHaveAttribute(
    'href',
    '#flight-area',
  )
  await page.getByRole('button', { name: 'Observatory' }).click()
  await expectHero(page)
  await expect(page.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main')
})

test('Back before the swap point skips the push and ends on the hero', async ({ page }) => {
  // The warp, the System's download and reveal, the push to / and the return all run in real time.
  test.slow()
  await page.clock.install({ time: TEST_DATE })
  await openHero(page)
  // History: …, /about, / (the universe started on the hero and stays mounted).
  await page.getByRole('link', { name: 'About' }).first().click()
  await expect(page).toHaveURL(/\/about$/)
  await page.locator('.home-link').click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('.universe-scene')).toHaveCSS('opacity', '1')
  await pauseClock(page)
  await launch(page)
  await page.clock.runFor(50)
  await page.goBack()
  await expect(page).toHaveURL(/\/about$/)
  await page.clock.resume()
  // The warp finishes, the push is skipped, then the app goes to / and plays the return.
  await expect(page).toHaveURL(/\/$/, { timeout: 30_000 })
  await expectHero(page)
})

test('the Observatory button twice goes back only once', async ({ page }) => {
  await openHero(page)
  await flyIn(page)
  const home = page.getByRole('button', { name: 'Observatory' })
  await home.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter').catch(() => {})
  await expectHero(page)
  expect(new URL(page.url()).pathname).toBe('/')
})

// Feature 004, contracts/routes.md: the card's address and what leaves it.
test.describe('with a card open', () => {
  /** Lands on Contact from free flight: history is …, /, /system, /contact. */
  const land = async (page: Page) => {
    test.slow()
    await flyPaused(page, { reduce: true })
    await landAt(page, '/contact')
  }

  test('rules 3, 4 and 9: take-off goes back to the flight; Back from a card takes off too', async ({
    page,
  }) => {
    await land(page)
    await page.goBack()
    await expectAirborne(page, '/contact')
    await landAt(page, '/stack')
    await page.keyboard.press('Escape')
    await expectAirborne(page, '/stack')
    await page.clock.resume()
    await page.goBack()
    await expectHero(page)
  })

  test('rule 5: after Next mission, take-off replaces the address and keeps the first card behind', async ({
    page,
  }) => {
    const [first, second] = destinations.filter((d) => d.group === 'Projects')
    test.slow()
    await flyPaused(page, { reduce: true })
    await landAt(page, first!.id)
    await page.getByRole('button', { name: /Next mission/ }).click()
    await expectLanded(page, second!.id)
    const entries = await page.evaluate(() => history.length)
    await page.keyboard.press('Escape')
    await expectAirborne(page, second!.id)
    expect(await page.evaluate(() => history.length)).toBe(entries)
  })

  for (const [name, leaves] of [
    ['Observatory', expectHero],
    [
      'Terminal',
      async (page: Page) => {
        await expect(layer(page)).toHaveAttribute('data-journey', 'parked', { timeout: 15_000 })
        await expect(page).toHaveURL(/\/system$/)
        await expect(page.getByRole('heading', { level: 1, name: 'Map' })).toBeVisible()
      },
    ],
  ] as const)
    test(`rules 13 and 14: ${name} on the way to the next mission leaves from the flight, not the last card`, async ({
      page,
    }) => {
      const mission = destinations.find((d) => d.group === 'Projects')!
      test.slow()
      await flyPaused(page)
      await landAt(page, mission.id)
      await page.getByRole('button', { name: /Next mission/ }).click()
      await stepUntilAttr(page, 'data-journey', 'flying')
      await expect(page).toHaveURL((url) => url.pathname === mission.id)
      await page.clock.resume()
      await page.getByRole('button', { name }).click()
      await leaves(page)
    })

  test('rule 13: the Observatory button closes the card, then goes back to the hero', async ({
    page,
  }) => {
    await land(page)
    await page.clock.resume()
    await page.getByRole('button', { name: 'Observatory' }).click()
    await expectHero(page)
  })

  test('rules 14 and 18: Terminal closes the card and parks on the map', async ({ page }) => {
    await land(page)
    await page.clock.resume()
    await page.getByRole('button', { name: 'Terminal' }).click()
    await expect(layer(page)).toHaveAttribute('data-journey', 'parked', { timeout: 15_000 })
    await expect(page).toHaveURL(/\/system$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Map' })).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  test('rule 17: Plain view shows the page at the same address, and is remembered', async ({
    page,
  }) => {
    await land(page)
    await page.clock.resume()
    const entries = await page.evaluate(() => history.length)
    await page.getByRole('link', { name: 'Plain view' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-view', 'plain')
    await expect(page).toHaveURL(/\/contact$/)
    await expect(page.locator('main h1')).toBeFocused()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(await page.evaluate(() => history.length)).toBe(entries)
    expect(await page.evaluate(() => localStorage.getItem('sp:view'))).toBe('plain')
  })
})

// US3: Back and Forward between places (rules 8, 9, 11, 12), and links that stay plain (28, 29).
test.describe('Back and Forward between places', () => {
  const missions = destinations.filter((d) => d.group === 'Projects')
  /** History: /, /system, then a card each for the first three missions. */
  const threeCards = async (page: Page, reduce = true) => {
    test.slow()
    await flyPaused(page, { reduce })
    await landAt(page, missions[0]!.id)
    for (const next of missions.slice(1, 3)) {
      await page.getByRole('button', { name: /Next mission/ }).click()
      await expectLanded(page, next.id)
    }
  }

  test('rule 8: each step flies there and lands, with its address and title (SC-006)', async ({
    page,
  }) => {
    await threeCards(page)
    const [a, b, c] = missions.map((d) => d.id) as [string, string, string]
    const step = async (go: 'goBack' | 'goForward', id: string) => {
      await page[go]()
      await expectLanded(page, id)
      await expect(page).toHaveTitle(
        new RegExp(missions.find((d) => d.id === id)!.name.slice(1, -1)),
      )
    }
    await step('goBack', b)
    await step('goBack', a)
    await step('goForward', b)
    await step('goForward', c)
    await step('goBack', b)
    await step('goBack', a)
    // Rule 9: the flight is behind the first card.
    await page.goBack()
    await expectAirborne(page, a)
    // In flight, Forward flies there again.
    await page.goForward()
    await expectLanded(page, a)
  })

  test('rule 11: of two quick steps only the last counts', async ({ page }) => {
    await threeCards(page)
    await page.goBack()
    await page.goBack()
    await expect(page).toHaveURL((url) => url.pathname === missions[0]!.id)
    await expectLanded(page, missions[0]!.id)
  })

  test('rule 12: steering on the way keeps the ship, and the address settles on /system', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'keys on a laptop')
    await threeCards(page, false)
    await page.goBack()
    await stepUntilAttr(page, 'data-target', missions[1]!.id)
    await page.keyboard.down('w')
    await page.clock.runFor(100)
    await page.keyboard.up('w')
    await expect(flightHud(page)).not.toHaveAttribute('data-target')
    await expect(page).toHaveURL(/\/system$/)
  })

  test('rule 10: all the way back to / closes the card, then returns to the hero', async ({
    page,
  }) => {
    await threeCards(page)
    await page.clock.resume()
    await page.evaluate(() => history.go(-4))
    await expectHero(page)
  })

  test('rules 28 and 29: a project opened from the home page stays plain, and Back finds the same spot', async ({
    page,
  }) => {
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    const link = page.locator(`main a[href="${missions[0]!.id}"]`).first()
    await link.scrollIntoViewIfNeeded()
    const place = await page.evaluate(() => window.scrollY)
    expect(place).toBeGreaterThan(0)
    await link.click()
    await expect(page.getByRole('heading', { level: 1, name: missions[0]!.name })).toBeVisible()
    await expect(flightHud(page)).toHaveCount(0)
    await page.goBack()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(place - 60)
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(place + 60)
  })
})
