import { knob } from './support/touch.ts'
import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import {
  besideTheHole,
  expectAirborne,
  expectLanded,
  flyIntoTheHole,
  flyPaused,
  foldAutopilot,
  landAt,
  pickInAutopilot,
  stepUntilAttr,
} from './support/flight.ts'
import { choose, menuButton } from './support/menu.ts'
import { expectHill, expectSky, goIn, sign, skyArea } from './support/sky.ts'
import {
  expectHeard,
  expectSilent,
  fades,
  goingOn,
  level,
  listenIn,
  names,
  outputs,
  played,
  recordSoundFile,
} from './support/sound.ts'
import { chip, commandLine, expectClosed, lastBlock, open, send } from './support/terminal.ts'
import {
  expect,
  flightHud,
  flyIn,
  launch,
  settled,
  test,
  waitForUniverse,
} from './support/universe.ts'

// Feature 010: hear the trip, the terminal and the black hole, and mute them (specs/010-sound/quickstart.md).
const mute = (page: Page) => page.getByRole('button', { name: 'Mute' })
const area = (page: Page) => page.locator('#flight-area')
const announcer = (page: Page) => page.locator('#announcer')

/** The hero, with the sounds' file there. */
async function openHero(page: Page) {
  const file = recordSoundFile(page)
  await page.goto('/')
  await waitForUniverse(page, 'ready')
  await expect.poll(() => file.length).toBe(1)
  await expect(mute(page)).toBeVisible()
  await settled(page)
}

test.beforeEach(async ({ page }) => {
  await listenIn(page)
})
// `/system` and `/sky` are opened by their address: without a graphics card that takes a while.
test.use({ patient: true })
/** GitHub's machines draw in software, a frame in 200 ms: there a press waits for the frame it falls in. */
const AT_ONCE = process.env.CI ? 200 : 50

test.describe('the first press', () => {
  test('quickstart 1: nothing sounds, and no output exists, before it', async ({ page }) => {
    await openHero(page)
    await page.mouse.move(200, 300)
    await page.mouse.wheel(0, 40)
    await page.keyboard.press('Tab')
    await page.waitForTimeout(3000)
    expect(await outputs(page)).toEqual([])
  })

  test('quickstart 2: Launch stamps and whooshes within 50 ms, then the chords go on', async ({
    page,
  }) => {
    await openHero(page)
    await launch(page)
    await expectHeard(page)
    const first = await played(page)
    expect(first.map(({ name }) => name)).toEqual(['press', 'whoosh'])
    for (const { name, late } of first) expect(late, name).toBeLessThan(AT_ONCE)
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 30_000 })
    await expect.poll(() => goingOn(page)).toBe(0)
    // Only the chords are left, quiet but there.
    await expect.poll(() => level(page), { timeout: 15_000 }).toBeGreaterThan(-45)
    expect(await level(page)).toBeLessThan(-15)
  })

  test('quickstart 7: the mute button itself makes no sound, then or later', async ({ page }) => {
    await openHero(page)
    await startAndMute(page)
    await names(page)
    await flyIn(page)
    await expectSilent(page)
    expect(await names(page)).toEqual([])
  })

  test('the button waits for the first press; pressing it starts the sound (D-165)', async ({
    page,
  }) => {
    await openHero(page)
    await expect(mute(page)).toHaveAttribute('aria-pressed', 'true')
    await mute(page).click()
    await expectHeard(page)
    await expect(mute(page)).toHaveAttribute('aria-pressed', 'false')
  })

  test('a key that flies starts it on a shared link (D-165)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'flying with keys needs a keyboard')
    await page.goto('/system')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 30_000 })
    await foldAutopilotWithKeys(page)
    await area(page).focus()
    expect(await outputs(page)).toEqual([])
    await page.keyboard.press('ArrowUp')
    await expectHeard(page)
    await expect(mute(page)).toHaveAttribute('aria-pressed', 'false')
  })

  test('so does a finger that steers, and never taps (D-165)', async ({
    page,
    isMobile,
    touch,
  }) => {
    test.skip(!isMobile, 'a phone')
    await page.goto('/system')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 30_000 })
    expect(await outputs(page)).toEqual([])
    await touch.start([await knob(page, 0, -1)])
    await page.waitForTimeout(600)
    await touch.end()
    await expectHeard(page)
  })

  test('quickstart 6: muted, the choice stays, and the file isn’t even asked for', async ({
    page,
  }) => {
    await openHero(page)
    await startAndMute(page)
    const file = recordSoundFile(page)
    await page.reload()
    await waitForUniverse(page, 'ready')
    await expect(mute(page)).toHaveAttribute('aria-pressed', 'true')
    await flyIn(page)
    expect(await outputs(page)).toEqual([])
    expect(file).toEqual([])
  })

  test('quickstart 16: muted on /system, M turns it on before anything else is pressed', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'M needs a keyboard')
    await page.addInitScript(() => localStorage.setItem('sp:muted', 'yes'))
    await page.goto('/system')
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 30_000 })
    await foldAutopilotWithKeys(page)
    await area(page).focus()
    expect(await outputs(page)).toEqual([])
    await page.keyboard.press('m')
    await expectHeard(page)
    // The file has a second to bring the stamp with it (gate.ts), too little for a slow machine.
    if (!process.env.CI) await expect.poll(() => names(page)).toEqual(['press'])
    await expect(announcer(page)).toContainText('Sound on')
  })
})

/** The first press of the button starts the sound, the second mutes it (D-165). */
async function startAndMute(page: Page) {
  await mute(page).click()
  await expect(mute(page)).toHaveAttribute('aria-pressed', 'false')
  await mute(page).click()
  await expect(mute(page)).toHaveAttribute('aria-pressed', 'true')
}

/** Without a click, which would open the output by itself. */
async function foldAutopilotWithKeys(page: Page) {
  if ((await flightHud(page).getAttribute('data-autopilot')) === 'open')
    await page.keyboard.press('Escape')
}

test('quickstart 3: a skipped launch falls silent with it', async ({ page }) => {
  await openHero(page)
  await launch(page)
  await expectHeard(page)
  await page.waitForTimeout(600)
  // The stamp is over, the whoosh isn't.
  expect(await goingOn(page)).toBeGreaterThan(0)
  await page.keyboard.press('Escape')
  // Left alone, it would go on for two seconds more.
  await expect.poll(() => goingOn(page), { timeout: 1000 }).toBe(0)
})

test('quickstart 4: landing, its card, and closing it', async ({ page }) => {
  test.setTimeout(120_000)
  await flyPaused(page)
  await foldAutopilot(page)
  await played(page)
  await landAt(page, '/contact')
  const landing = (await names(page)).filter((name) => name !== 'press')
  expect(landing).toEqual(['land', 'cardOpen'])
  await page.getByRole('button', { name: /Take off/ }).click()
  expect(await names(page)).toEqual(['press', 'cardClose'])
  await stepUntilAttr(page, 'data-journey', 'approaching')
})

test('quickstart 5: the button and M, on every screen and on a card', async ({
  page,
  isMobile,
}) => {
  test.setTimeout(150_000)
  const pressM = async (where: string, now: 'off' | 'on') => {
    await page.keyboard.press('m')
    await page.clock.runFor(500)
    await (now === 'off' ? expectSilent(page) : expectHeard(page))
    await expect(announcer(page), where).toContainText(`Sound ${now}`)
  }
  const press = async (now: 'off' | 'on') => {
    await mute(page).click()
    await page.clock.runFor(500)
    await (now === 'off' ? expectSilent(page) : expectHeard(page))
    await expect(mute(page)).toHaveAttribute('aria-pressed', String(now === 'off'))
  }
  await flyPaused(page)
  await foldAutopilot(page)
  await expectHeard(page)
  await press('off')
  await press('on')
  // The mouse left the focus on the flight, so its keys go on working.
  await expect(area(page)).toBeFocused()
  if (!isMobile) {
    await pressM('flight', 'off')
    await pressM('flight', 'on')
  }
  await landAt(page, '/contact')
  await press('off')
  await press('on')
  if (!isMobile) {
    await pressM('card', 'off')
    await pressM('card', 'on')
  }
})

test('quickstart 5: on the landing page only the button, in the sky both', async ({
  page,
  isMobile,
}) => {
  await openHero(page)
  if (!isMobile) {
    await page.keyboard.press('m')
    expect(await outputs(page)).toEqual([])
  }
  await goIn(page)
  await expectHeard(page)
  expect(await names(page)).toEqual(['press', 'turn'])
  await expect(mute(page)).toHaveCount(1)
  await mute(page).click()
  await expectSilent(page)
  await expect(skyArea(page)).toBeFocused()
  if (isMobile) await mute(page).click()
  else await page.keyboard.press('m')
  await expectHeard(page)
  await names(page)
  const before = await fades(page)
  expect(before).toBeGreaterThan(0)
  await page.locator('.sky-hud .flight-home').click()
  await expectHill(page)
  expect(await names(page)).toEqual(['press', 'turn back'])
  await expect(mute(page)).toHaveCount(1)
  // One sound all the way: it doesn't dip as the button changes places.
  expect(await fades(page)).toBe(before)
  await expectHeard(page)
  await mute(page).click()
  await expectSilent(page)
})

test.describe('quickstart 8: heard only where its button is', () => {
  test('below the hero it is silent, and back at the top it returns', async ({ page }) => {
    await openHero(page)
    await goIn(page)
    await page.keyboard.press('Escape')
    await expectHill(page)
    await expectHeard(page)
    await page.evaluate(() => window.scrollTo(0, window.innerHeight * 1.2))
    await expectSilent(page)
    await page.evaluate(() => window.scrollTo(0, 0))
    await expectHeard(page)
  })

  test('a hidden tab and plain view', async ({ page }) => {
    await openHero(page)
    await flyIn(page)
    await expectHeard(page)
    const hide = (hidden: boolean) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'hidden', { configurable: true, value })
        document.dispatchEvent(new Event('visibilitychange'))
      }, hidden)
    await hide(true)
    await expectSilent(page)
    await hide(false)
    await expectHeard(page)
    await choose(page, 'Plain view')
    await expectSilent(page)
    await names(page)
    // On a plain page nothing makes a sound, and there is no button for it.
    await expect(mute(page)).toHaveCount(0)
    await page.locator('.site-header a').first().click()
    expect(await names(page)).toEqual([])
    expect(await outputs(page)).toEqual(['suspended'])
  })
})

test('quickstart 9: muted in one tab, muted in the other', async ({ page, context }) => {
  await openHero(page)
  await goIn(page)
  await expectHeard(page)
  const other = await context.newPage()
  await other.goto('/about')
  await other.evaluate(() => localStorage.setItem('sp:muted', 'yes'))
  await expectSilent(page)
  await expect(mute(page)).toHaveAttribute('aria-pressed', 'true')
  await other.evaluate(() => localStorage.removeItem('sp:muted'))
  await expectHeard(page)
  await other.close()
})

test.describe('quickstart 13: with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })
  test('the launch and the turn are one breath each', async ({ page }) => {
    await openHero(page)
    await sign(page).press('Enter')
    await expectSky(page)
    await expectHeard(page)
    expect(await names(page)).toEqual(['press', 'breath'])
    await page.keyboard.press('Escape')
    await expectHill(page)
    await names(page)
    await launch(page)
    await expect(flightHud(page)).toHaveAttribute('data-journey', 'flying', { timeout: 30_000 })
    expect(await names(page)).toEqual(['press', 'breath'])
  })
})

test.describe('without the sounds', () => {
  test.use({ allowedConsoleErrors: [/net::ERR_FAILED/] })
  test('a file that never comes: no button, and the site goes on (FR-015)', async ({ page }) => {
    let refused = 0
    await page.route('**/_next/static/chunks/*.js', async (route) => {
      const response = await route.fetch()
      if (!(await response.text()).includes('createDynamicsCompressor'))
        return route.fulfill({ response })
      await route.abort()
      refused++
    })
    await page.goto('/')
    await waitForUniverse(page, 'ready')
    // The bundler asks once more by itself; only then has it failed.
    await expect.poll(() => refused, { timeout: 15_000 }).toBe(2)
    await expect(mute(page)).toHaveCount(0)
    await flyIn(page)
    expect(await outputs(page)).toEqual([])
  })
})

test.describe('the button in its places', () => {
  /** Every shown control of the bar, and whether one covers another. */
  const boxes = (page: Page, selector: string) =>
    page.locator(selector).evaluateAll((elements) =>
      elements
        .filter((element) => (element as HTMLElement).offsetParent !== null)
        .map((element) => {
          const { left, top, right, bottom } = element.getBoundingClientRect()
          return { name: element.textContent || element.ariaLabel, left, top, right, bottom }
        }),
    )
  const apart = (all: Awaited<ReturnType<typeof boxes>>) => {
    for (const [i, a] of all.entries())
      for (const b of all.slice(i + 1))
        expect(
          a.right <= b.left + 0.5 ||
            b.right <= a.left + 0.5 ||
            a.bottom <= b.top + 0.5 ||
            b.bottom <= a.top + 0.5,
          `${a.name} and ${b.name}`,
        ).toBe(true)
  }
  const wide = (page: Page) =>
    page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )
  const axe = async (page: Page, where: string) =>
    expect((await new AxeBuilder({ page }).include(where).analyze()).violations).toEqual([])

  test('on the hero: in the corner, before the menu, 44 px, and axe is content', async ({
    page,
    isMobile,
  }) => {
    await openHero(page)
    const box = (await mute(page).boundingBox())!
    expect(box).toMatchObject({ width: 44, height: 44 })
    expect(box.y).toBeLessThan(20)
    const menu = (await menuButton(page).boundingBox())!
    expect(menu).toMatchObject({ y: box.y, width: 44, height: 44 })
    expect(page.viewportSize()!.width - menu.x - menu.width).toBeLessThan(20)
    expect(await wide(page)).toBe(true)
    await axe(page, '.corner-slot')
    if (isMobile) return
    await sign(page).focus()
    await page.keyboard.press('Tab')
    await expect(mute(page)).toBeFocused()
  })

  test('in flight and in the sky the bars keep to one row, and axe is content', async ({
    page,
  }) => {
    await openHero(page)
    await flyIn(page)
    await foldAutopilotWithKeys(page)
    const flight = await boxes(page, '.flight-bar button')
    expect(flight.map(({ name }) => name)).toContain('Mute')
    apart(flight)
    expect(new Set(flight.map(({ top }) => Math.round(top))).size).toBe(1)
    await axe(page, '.flight-bar')
    await page.goto('/sky')
    await expectSky(page)
    const sky = await boxes(page, '.sky-hud .flight-bar button')
    expect(sky.map(({ name }) => name)).toContain('Mute')
    apart(sky)
    expect(new Set(sky.map(({ top }) => Math.round(top))).size).toBe(1)
    await axe(page, '.sky-hud .flight-bar')
  })

  test('at 400 % zoom it covers no other control (SC-007)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'zoom is checked on the laptop')
    test.setTimeout(150_000)
    await page.setViewportSize({ width: 320, height: 256 })
    await openHero(page)
    apart(await boxes(page, '.hero-corner button, .hero button, .hero a'))
    expect(await wide(page)).toBe(true)
    await startAndMute(page)
    await mute(page).click()
    await flyIn(page)
    await foldAutopilotWithKeys(page)
    apart(await boxes(page, '.flight-bar button'))
    await expect(mute(page)).toBeInViewport({ ratio: 1 })
    await page.goto('/sky')
    await expectSky(page)
    apart(await boxes(page, '.sky-hud .flight-bar button'))
    await expect(mute(page)).toBeInViewport({ ratio: 1 })
  })
})

test.describe('the terminal', () => {
  test('quickstart 10: its switch, its hum and its keys', async ({ page, isMobile }) => {
    await openHero(page)
    await flyIn(page)
    await names(page)
    await open(page)
    expect((await names(page)).sort()).toEqual(['hum', 'press', 'switch'])
    if (isMobile) {
      await chip(page, 'ls').tap()
      expect(await names(page)).toEqual(['key'])
    } else {
      await page.keyboard.type('ls', { delay: 80 })
      expect(await names(page)).toEqual(['key', 'key'])
      // Held down, pasted, and the shortcut that pastes; far enough apart for each to be heard.
      for (let i = 0; i < 3; i++) {
        await page.waitForTimeout(100)
        await page.keyboard.down('x')
      }
      await page.keyboard.up('x')
      await page.waitForTimeout(100)
      await page.keyboard.insertText('pasted')
      await page.keyboard.press('Control+KeyV')
      expect(await names(page)).toEqual(['key'])
    }
    // Its own void, once the text has been eaten.
    await send(page, 'echo "an old bug" > /dev/null')
    await expect.poll(() => names(page), { timeout: 10_000 }).toContain('zip')
    expect(await goingOn(page)).toBeGreaterThan(0)
    await page.getByRole('button', { name: /^OFF/ }).click()
    await expectClosed(page)
    expect(await names(page)).toEqual(['switch'])
    // The hum went with it: only the chords go on.
    await expect.poll(() => goingOn(page)).toBe(0)
    await expectHeard(page)
  })

  test('its command mutes and unmutes, over the button it covers', async ({ page }) => {
    await openHero(page)
    await flyIn(page)
    await open(page)
    await send(page, 'mute')
    await expect(lastBlock(page)).toContainText('Sound off.')
    await expectSilent(page)
    await names(page)
    await send(page, 'mute')
    await expect(lastBlock(page)).toContainText('Sound on.')
    await expectHeard(page)
    expect(await names(page)).toEqual(expect.arrayContaining(['hum', 'press']))
    await commandLine(page).press('Escape')
    await expectClosed(page)
    await expect(mute(page)).toHaveAttribute('aria-pressed', 'false')
  })

  test('over a plain page it is silent, and mute says why', async ({ page }) => {
    await page.goto('/about')
    await open(page)
    await send(page, 'mute')
    await expect(lastBlock(page)).toContainText('Sound off.')
    await expect(lastBlock(page)).toContainText('Pages like this one are always silent.')
    await send(page, 'mute')
    await expect(lastBlock(page)).toContainText('Sound on.')
    expect(await outputs(page)).toEqual([])
  })
})

test.describe('quickstart 11: the letters', () => {
  /** What one round of the hero's loop sounds like: 12 s, and four times that in software. */
  async function round(page: Page): Promise<string[]> {
    for (const phase of ['pull', 'gone', 'return', 'whole'])
      await expect(page.locator('.hero')).toHaveAttribute('data-phase', phase, { timeout: 60_000 })
    return (await names(page)).filter((name) => name !== 'press')
  }
  const ROUND = [...Array<string>(6).fill('zip'), 'asteroid', 'crack']
  test.beforeEach(async ({ page }) => {
    test.setTimeout(240_000)
    await openHero(page)
    // The first press starts the sound, and this one stays here.
    await mute(page).click()
    await expectHeard(page)
  })

  test('the first round is heard, the second isn’t', async ({ page }) => {
    expect(await round(page)).toEqual(ROUND)
    expect(await round(page)).toEqual([])
  })

  test('back from another page they are heard again (D-147)', async ({ page }) => {
    expect(await round(page)).toEqual(ROUND)
    await page.locator('main a[href="/about"]').first().click()
    await expect(page).toHaveURL(/\/about$/)
    await expectSilent(page)
    await page.goBack()
    await expect(mute(page)).toBeVisible()
    // Back is where the link was, below the first screen: silent until the button is in view.
    await page.evaluate(() => window.scrollTo(0, 0))
    await expectHeard(page)
    expect(await round(page)).toEqual(ROUND)
  })
})

test('quickstart 12: the trap rumbles until its words, or until the autopilot frees the ship', async ({
  page,
}) => {
  test.setTimeout(240_000)
  await besideTheHole(page)
  await names(page)
  await flyIntoTheHole(page)
  expect(await names(page)).toEqual(['trap'])
  expect(await goingOn(page)).toBeGreaterThan(0)
  await page.keyboard.up('w')
  await stepUntilAttr(page, 'data-journey', 'trapped')
  await stepUntilAttr(page, 'data-journey', 'flying')
  // The words end in a stamp.
  expect(await names(page)).toEqual(['collected', 'press'])
  await expect.poll(() => goingOn(page)).toBe(0)

  await landAt(page, '/dev/null')
  await page.keyboard.press('Escape')
  await expectAirborne(page, '/dev/null')
  await page.locator('#flight-area').focus()
  await names(page)
  await flyIntoTheHole(page)
  await page.keyboard.up('w')
  await page.clock.runFor(1200)
  await pickInAutopilot(page, '/dev/null')
  await expect(flightHud(page)).not.toHaveAttribute('data-falling')
  await expect.poll(() => goingOn(page)).toBe(0)
  await expectLanded(page, '/dev/null')
  expect(await names(page)).not.toContain('collected')
})

test('what the void eats in flight makes its zip', async ({ page }) => {
  test.setTimeout(90_000)
  await flyPaused(page)
  await landAt(page, '/dev/null')
  await names(page)
  await page.locator('.land-card .void-input').fill('an old bug')
  await page.getByRole('dialog').getByRole('button', { name: 'Feed the void' }).click()
  await expect
    .poll(
      async () => {
        await page.clock.runFor(500)
        return names(page)
      },
      { intervals: [0], timeout: 40_000 },
    )
    .toContain('zip')
})
