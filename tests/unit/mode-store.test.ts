// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { createModeStore, syncHtml, type ModeStore } from '../../src/state/mode-store.ts'
import { VIEW_KEY, resetViewChoiceMemory, visit } from '../../src/state/view-choice.ts'

// data-model.md › Universe status; contracts/hero-dom.md › State attributes on <html>.
let store: ModeStore
const state = () => store.getState()

beforeEach(() => {
  localStorage.clear()
  resetViewChoiceMemory()
  visit.reset()
  store = createModeStore('universe')
})
afterEach(() => {
  document.documentElement.removeAttribute('data-view')
  document.documentElement.removeAttribute('data-universe')
})

describe('Universe status transitions', () => {
  test('off → checking → loading → ready', () => {
    expect(state().universe).toBe('off')
    state().start()
    expect(state().universe).toBe('checking')
    state().checked('high')
    expect(state()).toMatchObject({ universe: 'loading', tier: 'high', view: 'universe' })
    state().firstFrame()
    expect(state().universe).toBe('ready')
  })

  // D-072: with the loading screen's stamp, ready waits until it has left.
  test('first frame with a wait: drawn while still loading, then ready after the wait', () => {
    vi.useFakeTimers()
    try {
      state().start()
      state().checked('high')
      state().firstFrame(550)
      expect(state()).toMatchObject({ universe: 'loading', drawn: true })
      vi.advanceTimersByTime(549)
      expect(state().universe).toBe('loading')
      vi.advanceTimersByTime(1)
      expect(state()).toMatchObject({ universe: 'ready', drawn: false })
    } finally {
      vi.useRealTimers()
    }
  })

  test('a plain pick during the wait wins: the universe never becomes ready', () => {
    vi.useFakeTimers()
    try {
      state().start()
      state().checked('high')
      state().firstFrame(550)
      state().pickPlain()
      vi.advanceTimersByTime(600)
      expect(state()).toMatchObject({ universe: 'off', view: 'plain', drawn: false })
    } finally {
      vi.useRealTimers()
    }
  })

  test('a failure during the wait cancels it: a retry gets its own full stamp', () => {
    vi.useFakeTimers()
    try {
      state().start()
      state().checked('high')
      state().firstFrame(550)
      vi.advanceTimersByTime(300)
      state().fail()
      state().tryAgain()
      state().checked('high')
      state().firstFrame(550)
      vi.advanceTimersByTime(300)
      expect(state()).toMatchObject({ universe: 'loading', drawn: true })
      vi.advanceTimersByTime(250)
      expect(state().universe).toBe('ready')
    } finally {
      vi.useRealTimers()
    }
  })

  test('checking with tier none → off, plain', () => {
    state().start()
    state().checked('none')
    expect(state()).toMatchObject({ universe: 'off', view: 'plain', tier: 'none' })
  })

  test('a failure while loading or running → failed, plain, failedThisVisit; sp:view untouched', () => {
    for (const reach of [() => {}, () => state().firstFrame()]) {
      store = createModeStore('universe')
      visit.reset()
      localStorage.setItem(VIEW_KEY, 'universe')
      state().start()
      state().checked('medium')
      reach()
      state().fail()
      expect(state()).toMatchObject({ universe: 'failed', view: 'plain' })
      expect(visit.get().failedThisVisit).toBe(true)
      expect(localStorage.getItem(VIEW_KEY)).toBe('universe')
    }
  })

  test('"try again" clears failedThisVisit and goes back to checking', () => {
    state().start()
    state().checked('low')
    state().fail()
    state().tryAgain()
    expect(state()).toMatchObject({ universe: 'checking', view: 'universe' })
    expect(visit.get().failedThisVisit).toBe(false)
  })

  test('a plain pick from any status → off, writes sp:view = plain', () => {
    const reach = [
      () => {},
      () => state().start(),
      () => (state().start(), state().checked('high')),
      () => (state().start(), state().checked('high'), state().firstFrame()),
      () => (state().start(), state().checked('high'), state().fail()),
    ]
    for (const go of reach) {
      store = createModeStore('universe')
      localStorage.clear()
      go()
      state().pickPlain()
      expect(state()).toMatchObject({ universe: 'off', view: 'plain' })
      expect(localStorage.getItem(VIEW_KEY)).toBe('plain')
    }
  })

  test('"continue in plain view" → off and plainThisVisit, without writing sp:view (D-058)', () => {
    state().start()
    state().checked('high')
    state().continueInPlain()
    expect(state()).toMatchObject({ universe: 'off', view: 'plain' })
    expect(visit.get().plainThisVisit).toBe(true)
    expect(localStorage.getItem(VIEW_KEY)).toBeNull()
  })

  test('"Enter the universe" writes sp:view = universe and starts it', () => {
    store = createModeStore('plain')
    state().enter()
    expect(state()).toMatchObject({ universe: 'checking', view: 'universe' })
    expect(localStorage.getItem(VIEW_KEY)).toBe('universe')
  })

  test('"Enter the universe" after a failure clears failedThisVisit and starts again', () => {
    state().start()
    state().checked('medium')
    state().fail()
    state().enter()
    expect(state()).toMatchObject({ universe: 'checking', view: 'universe' })
    expect(visit.get().failedThisVisit).toBe(false)
  })

  test('"try again" and a failure do nothing outside their statuses', () => {
    state().tryAgain()
    expect(state().universe).toBe('off')
    state().fail()
    expect(state().universe).toBe('off')
    expect(visit.get().failedThisVisit).toBe(false)
  })

  test('a device-check file that fails to download fails the universe, with try again', () => {
    state().start()
    state().fail()
    expect(state()).toMatchObject({ universe: 'failed', view: 'plain' })
    expect(visit.get().failedThisVisit).toBe(true)
    state().tryAgain()
    expect(state().universe).toBe('checking')
  })

  test('events that do not fit the current status are ignored', () => {
    state().firstFrame()
    state().fail()
    state().checked('high')
    expect(state().universe).toBe('off')
  })

  test('the tier drops one step during the visit and never rises', () => {
    state().start()
    state().checked('high')
    state().dropTier()
    expect(state().tier).toBe('medium')
    state().dropTier()
    state().dropTier()
    expect(state().tier).toBe('low')
  })

  test('the picture gets less sharp with it, also on a phone, whose tier can’t drop (D-164)', () => {
    state().start()
    state().checked('high', 2)
    state().dropTier()
    expect(state()).toMatchObject({ tier: 'medium', sharpness: 1.5 })
    state().dropTier()
    expect(state()).toMatchObject({ tier: 'low', sharpness: 1 })
    store = createModeStore('universe')
    state().start()
    state().checked('low', 2)
    state().dropTier()
    expect(state()).toMatchObject({ tier: 'low', sharpness: 1.5 })
  })

  test('what was too slow stays lower for the visit, also after plain view (D-164)', () => {
    state().start()
    state().checked('high', 2)
    state().dropTier()
    state().pickPlain()
    state().enter()
    state().checked('high', 2)
    expect(state()).toMatchObject({ tier: 'medium', sharpness: 1.5 })
  })
})

describe('an arrival by address (feature 004, data-model.md › Arrival)', () => {
  const arrival = { path: '/about', by: 'address' } as const
  beforeEach(() => {
    store = createModeStore('plain')
  })
  const load = () => {
    state().arrive('/about')
    state().checked('high')
  }

  test('the page stays while the universe loads, until the print-in starts', () => {
    state().arrive('/about')
    expect(state()).toMatchObject({ universe: 'checking', view: 'plain', arrival })
    state().checked('high')
    expect(state()).toMatchObject({ universe: 'loading', view: 'plain', canEnter: true, arrival })
    state().firstFrame()
    expect(state()).toMatchObject({ universe: 'ready', view: 'plain', arrival })
    state().printing()
    expect(state()).toMatchObject({ universe: 'ready', view: 'universe', arrival: null })
    expect(localStorage.getItem(VIEW_KEY)).toBeNull()
  })

  test('nothing prints before the scene is ready, or without an arrival', () => {
    load()
    state().printing()
    expect(state()).toMatchObject({ universe: 'loading', view: 'plain', arrival })
    state().giveUp()
    state().printing()
    expect(state().view).toBe('plain')
  })

  test.each(['checking', 'loading', 'ready'])('giving up while %s: the page wins', (when) => {
    state().arrive('/about')
    if (when !== 'checking') state().checked('high')
    if (when === 'ready') state().firstFrame()
    expect(state().universe).toBe(when)
    state().giveUp()
    expect(state()).toMatchObject({ universe: 'off', view: 'plain', canEnter: true, arrival: null })
    expect(visit.get().failedThisVisit).toBe(false)
    expect(localStorage.getItem(VIEW_KEY)).toBeNull()
  })

  test('stopping an arrival of a universe that was already loaded keeps it loaded', () => {
    state().start()
    state().checked('high')
    state().firstFrame()
    state().enter('/about')
    expect(state()).toMatchObject({ universe: 'ready', view: 'plain' })
    state().giveUp()
    expect(state()).toMatchObject({ universe: 'ready', view: 'universe', arrival: null })
  })

  test('once it prints, the page can no longer win', () => {
    load()
    state().firstFrame()
    state().printing()
    state().giveUp()
    expect(state()).toMatchObject({ universe: 'ready', view: 'universe' })
  })

  test('stopped by the button before it prints in: plain view stays remembered', () => {
    localStorage.setItem(VIEW_KEY, 'plain')
    state().enter('/about')
    state().checked('high')
    state().giveUp()
    expect(state()).toMatchObject({ universe: 'off', view: 'plain' })
    expect(localStorage.getItem(VIEW_KEY)).toBe('plain')
  })

  test('"Enter the universe" on a page arrives there, and is remembered once it prints in', () => {
    state().enter('/about')
    expect(state()).toMatchObject({
      universe: 'checking',
      view: 'plain',
      arrival: { path: '/about', by: 'button' },
    })
    expect(localStorage.getItem(VIEW_KEY)).toBeNull()
    state().checked('high')
    state().firstFrame()
    state().printing()
    expect(localStorage.getItem(VIEW_KEY)).toBe('universe')
  })

  test('a failure ends the arrival; "try again" with the address starts it again', () => {
    load()
    state().fail()
    expect(state()).toMatchObject({ universe: 'failed', view: 'plain', arrival: null })
    state().tryAgain('/about')
    expect(state()).toMatchObject({
      universe: 'checking',
      view: 'plain',
      arrival: { path: '/about', by: 'button' },
    })
  })

  test('a device that can’t, or a plain pick, ends it too', () => {
    state().arrive('/about')
    state().checked('none')
    expect(state()).toMatchObject({ universe: 'off', view: 'plain', arrival: null })
    load()
    state().pickPlain()
    expect(state()).toMatchObject({ universe: 'off', view: 'plain', arrival: null })
  })
})

describe('"Enter the universe" visibility (FR-020)', () => {
  test('unknown until decided; stayPlain records offer or unavailable', () => {
    expect(state().canEnter).toBeNull()
    state().stayPlain(true)
    expect(state()).toMatchObject({ canEnter: true, view: 'plain', universe: 'off' })
    state().stayPlain(false)
    expect(state().canEnter).toBe(false)
  })

  test('the device check decides it too: tier none hides it, any other tier shows it', () => {
    state().start()
    state().checked('none')
    expect(state().canEnter).toBe(false)
    store = createModeStore('universe')
    state().start()
    state().checked('low')
    expect(state().canEnter).toBe(true)
  })
})

describe('html attributes follow the store (contracts/hero-dom.md)', () => {
  test('data-view and data-universe are written at once and on every change', () => {
    const stop = syncHtml(store, document.documentElement)
    const html = document.documentElement
    expect(html.dataset.view).toBe('universe')
    expect(html.dataset.universe).toBe('off')
    state().start()
    expect(html.dataset.universe).toBe('checking')
    state().pickPlain()
    expect(html.dataset.view).toBe('plain')
    stop()
    state().enter()
    expect(html.dataset.universe).toBe('off')
  })
})
