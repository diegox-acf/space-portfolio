import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { nowSlugs, nowItems, projects, shippedFrom } from '../../content/index.ts'
import { NOW_KEY, readSeen, resetSeenMemory, told } from '../../src/state/seen-now.ts'
import { quietFlight, type FlightNow } from '../../src/universe/system/hud/quiet-flight.ts'
import { NewsNote, resetNews } from '../../src/universe/system/hud/news-note.tsx'
import { motion } from '../../tokens/generated/tokens.ts'

// Feature 007, now-dom.md › The message (FR-023, D-128).
const said = vi.hoisted(() => vi.fn())
vi.mock('../../content/now.ts', () => import('../fixtures/now-shipped.ts'))
vi.mock('../../src/ui/announcer.tsx', () => ({ announce: said }))

const { wait, stay, enough } = motion.news
const visible = nowItems.map((item) => item.slug)
const mission = projects.find((project) => shippedFrom(project.slug).length > 0)!
const TEXT = `New mission: ${mission.title} was on /now last time you were here.`

const note = () => document.querySelector('.news-note')
const pass = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const tab = (state: DocumentVisibilityState) =>
  act(() => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state)
    document.dispatchEvent(new Event('visibilitychange'))
  })

beforeEach(() => {
  vi.useFakeTimers()
  said.mockReset()
  localStorage.setItem(NOW_KEY, JSON.stringify(nowSlugs))
  resetSeenMemory()
  resetNews()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('the message for a returning visitor', () => {
  test('after two quiet seconds, for eight, announced and forgotten once', () => {
    render(<NewsNote quiet />)
    pass(wait - 1)
    expect(note()).toBeNull()
    expect(readSeen()).toEqual(nowSlugs)
    pass(1)
    expect(note()).toHaveTextContent(TEXT)
    expect(note()).toHaveAttribute('aria-hidden', 'true')
    expect(said).toHaveBeenCalledExactlyOnceWith(TEXT)
    expect(readSeen()).toEqual(visible)
    pass(stay - 1)
    expect(note()).not.toBeNull()
    pass(1)
    expect(note()).toBeNull()
    pass(60_000)
    expect(note()).toBeNull()
    expect(said).toHaveBeenCalledOnce()
  })

  test('the two seconds are without a break', () => {
    const { rerender } = render(<NewsNote quiet />)
    pass(wait - 100)
    rerender(<NewsNote quiet={false} />)
    pass(60_000)
    rerender(<NewsNote quiet />)
    pass(wait - 1)
    expect(note()).toBeNull()
    pass(1)
    expect(note()).not.toBeNull()
  })

  test('covered early, it steps back, then shows the rest, and is announced once', () => {
    const { rerender } = render(<NewsNote quiet />)
    pass(wait + 3000)
    rerender(<NewsNote quiet={false} />)
    expect(note()).toBeNull()
    pass(60_000)
    rerender(<NewsNote quiet />)
    expect(note()).toBeNull()
    pass(wait)
    expect(note()).toHaveTextContent(TEXT)
    pass(stay - 3000 - 1)
    expect(note()).not.toBeNull()
    pass(1)
    expect(note()).toBeNull()
    expect(said).toHaveBeenCalledOnce()
  })

  test('covered after enough time to read it, it is over: no rest that only flashes', () => {
    const { rerender } = render(<NewsNote quiet />)
    pass(wait + enough)
    rerender(<NewsNote quiet={false} />)
    pass(1000)
    rerender(<NewsNote quiet />)
    pass(60_000 / 2)
    expect(note()).toBeNull()
    expect(enough).toBeLessThan(stay)
  })

  test('back to the hero and out again: the rest is still there', () => {
    const { unmount } = render(<NewsNote quiet />)
    pass(wait + 1000)
    unmount()
    pass(60_000)
    render(<NewsNote quiet />)
    pass(wait)
    expect(note()).toHaveTextContent(TEXT)
    pass(stay - 1000)
    expect(note()).toBeNull()
    expect(said).toHaveBeenCalledOnce()
  })

  test('a hidden tab is a break too', () => {
    tab('hidden')
    render(<NewsNote quiet />)
    pass(60_000)
    expect(note()).toBeNull()
    tab('visible')
    pass(wait)
    expect(note()).not.toBeNull()
    tab('hidden')
    pass(60_000)
    expect(note()).toBeNull()
    tab('visible')
    pass(wait)
    expect(note()).not.toBeNull()
  })

  test('the mission was opened first, or nothing has shipped: nothing', () => {
    render(<NewsNote quiet />)
    pass(wait / 2)
    told(shippedFrom(mission.slug).map((item) => item.slug))
    pass(60_000)
    expect(note()).toBeNull()
    expect(said).not.toHaveBeenCalled()
  })
})

test('an item that is gone without shipping is forgotten in flight too (FR-019)', () => {
  localStorage.setItem(NOW_KEY, JSON.stringify(['removed', ...visible]))
  render(<NewsNote quiet />)
  pass(wait)
  expect(note()).toBeNull()
  expect(readSeen()).toEqual(visible)
})

describe('when the flight is quiet', () => {
  const free: FlightNow = {
    phase: 'flying',
    autopilot: { open: false, target: null },
    inRange: null,
    offer: null,
    falling: false,
    speaking: false,
    settings: false,
    terminal: 'closed',
    paused: false,
    failed: false,
  }
  test('free flight, and nothing that speaks or covers', () => {
    expect(quietFlight(free)).toBe(true)
    const breaks: Partial<FlightNow>[] = [
      { phase: 'approaching' },
      { phase: 'landing' },
      { phase: 'landed' },
      { phase: 'takingOff' },
      { phase: 'warping' },
      { phase: 'parked' },
      { phase: 'trapped' },
      { autopilot: { open: true, target: null } },
      { autopilot: { open: false, target: '/now' } },
      { inRange: '/now' },
      { offer: 'far' },
      { falling: true },
      // A hint or a note; the terminal, also while it loads or says that it couldn't.
      { speaking: true },
      { settings: true },
      { terminal: 'loading' },
      { terminal: 'open' },
      { paused: true },
      { failed: true },
    ]
    for (const change of breaks)
      expect(quietFlight({ ...free, ...change }), JSON.stringify(change)).toBe(false)
  })
})
